import { describe, expect, it } from 'vitest';

import { computedValues, DataError, entityFilters, handle, inMemoryProvider, seed } from '../../main/index.js';
import { agendaItem, app, approve, board, cancel, meeting, membership, organization, person } from '../model.js';

const at = (text: string) => Temporal.PlainDateTime.from(text);

function provider() {
  return inMemoryProvider(app, {
    seed: [
      seed(organization, [
        { id: 'o1', name: 'Acme', address: { city: 'Berlin', country: 'de' } },
        { id: 'o2', name: 'Globex', address: { city: 'Paris' } },
      ]),
      seed(person, [
        { id: 'p1', name: 'Ada', email: 'ada@example.com', organization: 'o1' },
        { id: 'p2', name: 'Bob', email: 'bob@example.com', organization: 'o1' },
      ]),
      seed(board, [{ id: 'b1', name: 'Finance' }, { id: 'b2', name: 'Audit' }]),
      seed(membership, [{ id: 'm1', board: 'b1', person: 'p1', role: 'chair' }]),
      seed(meeting, [
        { id: 'e1', board: 'b1', title: 'Budget', start: at('2026-03-01T10:00') },
        { id: 'e2', board: 'b1', title: 'Review', start: at('2026-01-15T09:00'), status: 'held' },
        { id: 'e3', board: 'b2', title: 'Audit kickoff', start: at('2026-02-01T14:00') },
      ]),
      seed(agendaItem, [
        { id: 'a1', meeting: 'e1', title: 'Opening', duration: 5, presenter: 'p1' },
        { id: 'a2', meeting: 'e1', title: 'Numbers', duration: 30 },
        { id: 'a3', meeting: 'e1', title: 'Closing', duration: 5 },
      ]),
    ],
    computed: [
      computedValues(person, {
        boards: (record, db) => db.all(membership).flatMap((each) => (each.person === record.id ? [each.board] : [])),
      }),
    ],
    filters: [
      entityFilters(meeting, {
        attendee: (record, value, db) =>
          db.all(membership).some((each) => each.person === value && each.board === record.board),
      }),
    ],
    actions: [
      handle(cancel, () => ({ status: 'cancelled' })),
      handle(approve, () => ({ approved: true })),
    ],
  });
}

describe('the in-memory data provider', () => {
  it('finds by conditions, sorts and pages', async () => {
    const data = provider();
    const result = await data.find(meeting, {
      where: { board: 'b1' },
      sort: [{ field: 'start', direction: 'asc' }],
      page: { offset: 0, limit: 1 },
    });

    expect(result.total).toBe(2);
    expect(result.records.map((each) => each.title)).toEqual(['Review']);
    expect(result.can.create).toBe(true);
  });

  it('finds by a range, a text and a group\'s field', async () => {
    const data = provider();

    const late = await data.find(meeting, { where: { start: { min: at('2026-02-01T00:00') } } });
    const texts = await data.find(meeting, { where: { title: { contains: 'AUD' } } });
    const cities = await data.find(organization, { where: { 'address.city': { startsWith: 'ber' } } });

    expect(late.records.map((each) => each.id).sort()).toEqual(['e1', 'e3']);
    expect(texts.records.map((each) => each.id)).toEqual(['e3']);
    expect(cities.records.map((each) => each.id)).toEqual(['o1']);
  });

  it('searches the fields of text', async () => {
    const result = await provider().find(organization, { search: 'glob' });

    expect(result.records.map((each) => each.name)).toEqual(['Globex']);
  });

  it('sorts a choice by the order of its values and a relation by its title', async () => {
    const data = provider();
    const byStatus = await data.find(meeting, { sort: [{ field: 'status', direction: 'asc' }] });
    const byBoard = await data.find(meeting, { sort: [{ field: 'board', direction: 'asc' }] });

    expect(byStatus.records.map((each) => each.status)).toEqual(['planned', 'planned', 'held']);
    expect(byBoard.records.map((each) => each.id)).toEqual(['e3', 'e1', 'e2']);
  });

  it('uses the app\'s filters', async () => {
    const result = await provider().find(meeting, { where: { attendee: 'p1' } });

    expect(result.records.map((each) => each.id).sort()).toEqual(['e1', 'e2']);
  });

  it('counts, computes and names the records a record points to', async () => {
    const data = provider();
    const acme = await data.get(organization, 'o1');
    const ada = await data.get(person, 'p1');

    expect(acme.people).toBe(2);
    expect(ada.boards).toEqual(['b1']);
    expect(ada.refs['organization']).toEqual([{ entity: 'organization', id: 'o1', title: 'Acme' }]);
    expect(ada.refs['boards']).toEqual([{ entity: 'board', id: 'b1', title: 'Finance' }]);
  });

  it('creates with the defaults, and refuses what is missing or taken', async () => {
    const data = provider();
    const created = await data.create(meeting, { board: 'b2', title: 'New', start: at('2026-05-01T10:00') });

    expect(created).toMatchObject({ status: 'planned', approved: false, version: '1', items: 0 });

    const taken = data.create(organization, { name: 'acme', address: {} });

    await expect(taken).rejects.toMatchObject({ kind: 'invalid', fields: { name: { key: 'unique' } } });
    await expect(data.create(membership, { board: 'b1', person: 'p1', role: 'member' })).rejects.toBeInstanceOf(
      DataError,
    );
  });

  it('updates by version, and refuses an old one', async () => {
    const data = provider();
    const acme = await data.get(organization, 'o1');
    const saved = await data.update(organization, 'o1', { name: 'Acme Inc', address: {} }, acme.version);

    expect(saved).toMatchObject({ name: 'Acme Inc', version: '2' });
    await expect(data.update(organization, 'o1', { name: 'X', address: {} }, acme.version)).rejects.toMatchObject({
      kind: 'conflict',
    });
  });

  it('removes with what a delete does: cascade, clear, links', async () => {
    const data = provider();

    await data.remove(board, ['b1']);

    expect((await data.find(meeting, {})).records.map((each) => each.id)).toEqual(['e3']);
    expect((await data.find(agendaItem, {})).total).toBe(0);
    expect((await data.find(membership, {})).total).toBe(0);

    await data.remove(organization, ['o1']);

    expect((await data.get(person, 'p1')).organization).toBeUndefined();
  });

  it('refuses to remove a record that another one needs, and removes nothing', async () => {
    const data = provider();

    await expect(data.remove(person, ['p2', 'p1'])).rejects.toMatchObject({
      kind: 'invalid',
      detail: { key: 'removeRestricted' },
    });
    expect((await data.find(person, {})).total).toBe(2);
  });

  it('keeps an order of its own within the parent', async () => {
    const data = provider();

    await data.move(agendaItem, 'a3', { before: 'a1' });

    const result = await data.find(agendaItem, { where: { meeting: 'e1' } });

    expect(result.records.map((each) => each.id)).toEqual(['a3', 'a1', 'a2']);
  });

  it('runs an action when its record allows it', async () => {
    const data = provider();

    await data.run(cancel, ['e1'], { reason: 'No quorum' });

    expect((await data.get(meeting, 'e1')).status).toBe('cancelled');
    await expect(data.run(cancel, ['e1'], { reason: 'Again' })).rejects.toMatchObject({ kind: 'invalid' });
    await expect(data.run(approve, ['e1', 'e2'], {})).rejects.toMatchObject({ kind: 'invalid' });
    expect((await data.get(meeting, 'e2')).approved).toBe(false);
  });

  it('reports a missing record', async () => {
    await expect(provider().get(meeting, 'nope')).rejects.toMatchObject({ kind: 'notFound' });
  });
});

import { describe, expect, it } from 'vitest';

import { and, not, or, today } from '../main/index.js';
import type { WireRequest } from '../main/wire/index.js';
import { answer, DOMAIN_FORMAT, domainToJson, QueryError, remoteData } from '../main/wire/index.js';
import {
  agendaItem,
  BoardId,
  board,
  cancel,
  domain,
  MeetingId,
  meeting,
  membership,
  PersonId,
} from './board-manager.js';
import { anna, backendOf, ben } from './engine/board-manager-engine.js';

// Both ends with nothing but JSON between them.
function ends(user = anna, backend = backendOf()) {
  const direct = backend.dataFor(user);
  const sent: WireRequest[] = [];
  const remote = remoteData(domain, async (request) => {
    const text = JSON.stringify(request);

    sent.push(JSON.parse(text));

    return JSON.parse(JSON.stringify(await answer(direct, JSON.parse(text))));
  });

  return { direct, remote, sent };
}

const m1 = MeetingId.of('m1');
const b1 = BoardId.of('b1');

// Days and times as their texts: two of them are equal for the test library whatever they are.
const texts = (value: unknown) => JSON.parse(JSON.stringify(value));

describe('the wire', () => {
  it('tells the day and the time zone', async () => {
    const { remote, sent } = ends();

    expect(texts(await remote.about())).toEqual({ timeZone: 'Europe/Berlin', today: '2027-01-10' });
    expect((await remote.about()).today).toBeInstanceOf(Temporal.PlainDate);
    expect(sent[0]).toEqual({ call: 'about' });
  });

  it('gives a record as the engine has it, with its days and times', async () => {
    const { direct, remote } = ends();
    const include = { board: ['name', 'chair'] } as const;
    const there = await direct.get(meeting, m1, { include });
    const here = await remote.get(meeting, m1, { include });

    expect(texts(here)).toEqual(texts(there));
    expect(here?.start).toBeInstanceOf(Temporal.PlainDateTime);
    expect(here?.start.equals(there?.start ?? '')).toBe(true);
    expect(here?.can).toEqual(there?.can);
    expect(await remote.get(meeting, MeetingId.of('none'))).toBeUndefined();
  });

  it('asks with conditions, also combined ones, a named filter and today', async () => {
    const { direct, remote, sent } = ends();
    const there = [
      await direct.find(meeting, {
        where: { board: b1 },
        sort: [{ by: 'start', direction: 'desc' }],
        page: { offset: 0, limit: 2 },
      }),
      await direct.find(meeting, { where: { start: { min: Temporal.PlainDateTime.from('2027-01-15T00:00') } } }),
      await direct.find(meeting, { where: { start: { min: today } } }),
      await direct.find(meeting, {
        where: or({ status: 'planned' }, and({ board: b1 }, not({ status: 'cancelled' }))),
      }),
      await direct.find(meeting, { where: { attendee: PersonId.of('anna') }, search: 'budget' }),
    ];
    const here = [
      await remote.find(meeting, {
        where: { board: b1 },
        sort: [{ by: 'start', direction: 'desc' }],
        page: { offset: 0, limit: 2 },
      }),
      await remote.find(meeting, { where: { start: { min: Temporal.PlainDateTime.from('2027-01-15T00:00') } } }),
      await remote.find(meeting, { where: { start: { min: today } } }),
      await remote.find(meeting, {
        where: or({ status: 'planned' }, and({ board: b1 }, not({ status: 'cancelled' }))),
      }),
      await remote.find(meeting, { where: { attendee: PersonId.of('anna') }, search: 'budget' }),
    ];

    expect(texts(here)).toEqual(texts(there));
    expect(there.map((page) => page.total)).not.toContain(0);

    expect(sent[1]).toMatchObject({
      call: 'find',
      entity: 'meeting',
      query: { where: { kind: 'where', where: { start: { min: '2027-01-15T00:00:00' } } } },
    });
    expect(sent[3]?.call === 'find' && sent[3].query?.['where']).toMatchObject({ kind: 'or' });
  });

  it('writes, and gives the refusals as they are', async () => {
    const { direct, remote } = ends();
    const created = await remote.create(meeting, {
      board: b1,
      title: 'Over the wire',
      start: Temporal.PlainDateTime.from('2027-03-01T10:00'),
    });

    expect(created.ok && created.value.start.toString()).toBe('2027-03-01T10:00:00');

    const id = created.ok ? created.value.id : m1;

    expect(await remote.update(meeting, id, { location: 'Room 1' })).toMatchObject({ value: { location: 'Room 1' } });
    // An emptied field.
    expect((await remote.update(meeting, id, { location: undefined })).ok).toBe(true);
    expect(await direct.get(meeting, id)).not.toHaveProperty('location');
    expect(await remote.update(meeting, id, { title: '' as never })).toMatchObject({
      ok: false,
      error: { kind: 'invalid', problems: [{ field: 'title', code: 'required' }] },
    });
    expect(await remote.update(meeting, id, { title: 'x' }, { version: 'old' })).toEqual({
      ok: false,
      error: { kind: 'conflict' },
    });
    expect(await remote.remove(meeting, [id])).toEqual({ ok: true, value: undefined });
    expect(await direct.get(meeting, id)).toBeUndefined();
  });

  it('runs an action, offers the choices and keeps a user\'s rights', async () => {
    const { direct, remote } = ends();

    expect(await remote.run(cancel, m1, { reason: 'Snow' })).toEqual({ ok: true, value: undefined });
    expect((await direct.get(meeting, m1))?.status).toEqual({ is: 'cancelled', reason: 'Snow' });

    const query = { values: { board: b1 }, show: ['name'] } as const;

    expect(texts(await remote.choices(membership, 'person', query))).toEqual(
      texts(await direct.choices(membership, 'person', query)),
    );
    const bens = ends(ben);

    expect(texts(await bens.remote.find(agendaItem))).toEqual(texts(await bens.direct.find(agendaItem)));
    expect(await bens.remote.update(board, b1, { name: 'x' })).toEqual({ ok: false, error: { kind: 'forbidden' } });
  });

  it('answers what is no request of the domain as malformed, and throws nothing', async () => {
    const { direct } = ends();
    const find = (query: unknown) => ({ call: 'find', entity: 'meeting', query });
    const where = (asked: unknown) => find({ where: { kind: 'where', where: asked } });
    const update = (changes: unknown) => ({ call: 'update', entity: 'meeting', id: 'm1', changes });
    const choices = (more: object) => ({
      call: 'choices',
      entity: 'membership',
      field: 'person',
      query: { values: {}, show: ['name'] },
      ...more,
    });

    const wrong: readonly (readonly [request: unknown, code: string])[] = [
      // The call, and the shape of each.
      [undefined, 'shape'],
      ['find', 'shape'],
      [{}, 'shape'],
      [{ call: 'sell', entity: 'meeting' }, 'shape'],
      [{ call: 'constructor', entity: 'meeting' }, 'shape'],
      [{ call: 'find' }, 'shape'],
      [find(5), 'shape'],
      [find({ limit: 3 }), 'shape'],
      [find({ search: 5 }), 'shape'],
      [find({ page: 1 }), 'shape'],
      [find({ include: { board: 'name' } }), 'shape'],
      [find({ where: { kind: 'exists' } }), 'shape'],
      [{ call: 'get', entity: 'meeting' }, 'shape'],
      [choices({ field: 5 }), 'shape'],
      [choices({ query: { values: 5, show: [] } }), 'shape'],
      [{ call: 'create', entity: 'meeting', values: [] }, 'shape'],
      [update(undefined), 'shape'],
      [{ ...update({}), version: 1 }, 'shape'],
      [{ call: 'remove', entity: 'meeting', ids: 'm1' }, 'shape'],
      [{ call: 'move', entity: 'agendaItem', id: 'i1', to: { before: 'i2', after: 'i3' } }, 'shape'],
      [{ call: 'run', entity: 'meeting', action: 'cancel', params: { reason: 'x' } }, 'shape'],
      [{ call: 'run', entity: 'meeting', action: 'cancel', ids: 'm1', params: 'x' }, 'shape'],
      // Names.
      [{ call: 'find', entity: 'meting' }, 'shape'],
      [{ call: 'find', entity: 'constructor' }, 'shape'],
      [{ call: 'move', entity: 'meeting', id: 'm1', to: { before: 'm2' } }, 'shape'],
      [{ call: 'run', entity: 'meeting', action: 'sell' }, 'shape'],
      [choices({ field: 'role' }), 'shape'],
      [choices({ query: { values: {}, show: ['nothing'] } }), 'shape'],
      [{ call: 'create', entity: 'meeting', values: { nothing: 1 } }, 'path'],
      [update({ nothing: 1 }), 'path'],
      [{ call: 'move', entity: 'agendaItem', id: 'i1', to: { before: 'i2', changes: { nothing: 1 } } }, 'path'],
      [{ call: 'run', entity: 'meeting', action: 'cancel', ids: 'm1', params: { nothing: 1 } }, 'path'],
      // What a condition and a query are refused for.
      [where({ nothing: 1 }), 'path'],
      [where({ constructor: 1 }), 'path'],
      [where({ title: { like: 'x' } }), 'operator'],
      [where({ start: { contains: 'x' } }), 'operator'],
      [where({ start: { min: 'soon' } }), 'value'],
      [where({ title: { in: 'x' } }), 'value'],
      [where({ title: { empty: 'yes' } }), 'value'],
      [find({ where: { kind: 'exists', entity: 'membership', where: { kind: 'where', where: {} } } }), 'shape'],
      [find({ sort: 'nothing' }), 'path'],
      [find({ sort: 'status.nothing' }), 'path'],
      [find({ page: { offset: -1, limit: 10 } }), 'page'],
      [find({ page: { offset: 0, limit: 0 } }), 'page'],
      [find({ include: { title: [] } }), 'include'],
      [find({ include: { board: ['nothing'] } }), 'include'],
      [{ call: 'find', entity: 'membership', query: { search: 'x' } }, 'search'],
    ];

    for (const [request, code] of wrong) {
      expect({ request, response: await answer(direct, request) }).toMatchObject({
        request,
        response: { ok: false, error: { kind: 'malformed', code, at: expect.any(String) } },
      });
    }
  });

  it('tells a malformed request as the engine does: a read throws, a write is refused', async () => {
    const { remote } = ends();

    await expect(remote.find(meeting, { where: { start: { min: 'soon' as never } } })).rejects.toBeInstanceOf(
      QueryError,
    );
    expect(await remote.update(meeting, m1, { nothing: 1 } as never)).toMatchObject({
      ok: false,
      error: { kind: 'malformed' },
    });
  });

  it('has no files', () => {
    expect(() => ends().remote.upload(new File([''], 'x'))).toThrow('Files are not sent as JSON');
  });
});

describe('the domain as JSON', () => {
  it('has what is described, and a mark in the place of a function', () => {
    const json = domainToJson(domain);

    expect(JSON.parse(JSON.stringify(json))).toEqual(json);
    expect(json).toMatchObject({
      format: DOMAIN_FORMAT,
      entities: {
        meeting: { name: 'meeting', fields: { board: { kind: 'belongsTo', target: 'board', required: true } } },
        membership: { fields: { since: { kind: 'date', readOnly: true, default: { ref: 'today' } } } },
      },
      formulas: { agendaItem: { recorded: { kind: 'derived', compute: { kind: 'function' } } } },
      filters: { meeting: { attendee: { type: { kind: 'id', name: 'person' }, condition: { kind: 'exists' } } } },
      checks: { meeting: [{ name: 'notAtNight', fields: ['title', 'start'], test: { kind: 'function' } }] },
      actions: {
        meeting: {
          cancel: {
            name: 'cancel',
            on: 'record',
            when: {
              kind: 'compare',
              path: 'status',
              operator: 'equals',
              with: { kind: 'values', values: ['planned'] },
            },
          },
        },
      },
      errors: ['boardBusy'],
    });
    expect(json.codes).toContain('notAtNight');
  });
});

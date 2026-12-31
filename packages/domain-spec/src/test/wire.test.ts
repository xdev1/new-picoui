import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { and, not, or, today } from '../main/index.js';
import type { WireRequest } from '../main/wire/index.js';
import { answer, domainToJson, remoteData } from '../main/wire/index.js';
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

beforeEach(() => {
  vi.spyOn(Temporal.Now, 'plainDateISO').mockReturnValue(Temporal.PlainDate.from('2027-01-10'));
});

afterEach(() => vi.restoreAllMocks());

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

  it('answers what does not fit the domain as invalid, and files are not its matter', async () => {
    const { direct, remote } = ends();
    const problemsOf = async (request: unknown) => {
      const response = await answer(direct, request);

      return response.ok ? [] : response.error.kind === 'invalid' ? response.error.problems : [];
    };

    expect(await problemsOf({ call: 'find', entity: 'meting' })).toEqual([{ field: 'entity', code: 'unknown' }]);
    expect(await problemsOf({ call: 'sell', entity: 'meeting' })).toEqual([{ field: 'call', code: 'unknown' }]);
    expect(await problemsOf({ call: 'run', entity: 'meeting', action: 'sell' })).toEqual([
      { field: 'action', code: 'unknown' },
    ]);
    expect(
      await problemsOf({
        call: 'find',
        entity: 'meeting',
        query: { where: { kind: 'where', where: { start: { min: 'soon' } } } },
      }),
    ).toEqual([{ field: 'where.start', code: 'type' }]);
    expect(await problemsOf({ call: 'find', entity: 'meeting', query: { where: { kind: 'exists' } } })).toEqual([
      { field: 'where', code: 'type' },
    ]);
    await expect(remote.find(meeting, { where: { start: { min: 'soon' as never } } })).rejects.toThrow(
      'where.start type',
    );
    expect(() => remote.upload(new File([''], 'x'))).toThrow('Files are not sent as JSON');
  });
});

describe('the domain as JSON', () => {
  it('has what is described, and a mark in the place of a function', () => {
    const json = domainToJson(domain);

    expect(JSON.parse(JSON.stringify(json))).toEqual(json);
    expect(json).toMatchObject({
      timeZone: 'Europe/Berlin',
      entities: {
        meeting: { name: 'meeting', fields: { board: { kind: 'belongsTo', target: 'board', required: true } } },
        membership: { fields: { since: { kind: 'date', readOnly: true, default: { ref: 'today' } } } },
      },
      formulas: { agendaItem: { recorded: { kind: 'derived', compute: { kind: 'function' } } } },
      filters: { meeting: { attendee: { type: { kind: 'id', name: 'person' }, condition: { kind: 'exists' } } } },
      checks: { meeting: [{ name: 'notAtNight', fields: ['title', 'start'], test: { kind: 'function' } }] },
      actions: { meeting: { cancel: { name: 'cancel', on: 'record', when: { kind: 'function' } } } },
      errors: ['boardBusy'],
    });
    expect(json['codes']).toContain('notAtNight');
  });
});

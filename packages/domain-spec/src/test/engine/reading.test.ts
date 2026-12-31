import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { Data } from '../../main/index.js';
import { and, exists, not, or, today } from '../../main/index.js';
import {
  AgendaItemId,
  agendaItem,
  BoardId,
  board,
  MeetingId,
  meeting,
  membership,
  organization,
  PersonId,
  person,
} from '../board-manager.js';
import { admin, anna, backendOf, ben } from './board-manager-engine.js';

beforeEach(() => {
  vi.spyOn(Temporal.Now, 'plainDateISO').mockReturnValue(Temporal.PlainDate.from('2027-01-10'));
});

afterEach(() => vi.restoreAllMocks());

const idsOf = ({ records }: { records: readonly { id: string }[] }) => records.map(({ id }) => id);

describe('a record', () => {
  it('has its values, the computed ones too, and no empty ones', async () => {
    const data = backendOf().dataFor(anna);

    expect(await data.get(board, BoardId.of('b1'))).toMatchObject({
      id: 'b1',
      name: 'Supervisory board',
      chair: 'anna',
      members: 2,
      meetings: 3,
      nextMeeting: Temporal.PlainDateTime.from('2027-01-20T09:00'),
      hidden: [],
      related: {},
    });
    expect(await data.get(board, BoardId.of('b1'))).not.toHaveProperty('description');

    const budget = await data.get(meeting, MeetingId.of('m1'));

    expect(budget).toMatchObject({ duration: 45, items: 3, sections: 2, status: { is: 'planned' } });
    expect(budget?.end?.toString()).toBe('2027-02-01T10:45:00');
    expect(await data.get(membership, 'ms1' as never)).toMatchObject({ organization: 'o1', email: 'anna@example.org' });
    // In the order of the memberships: by their role.
    expect(await data.get(person, PersonId.of('ben'))).toMatchObject({
      boards: ['b2', 'b1'],
      roles: ['chair', 'member'],
    });
    expect(await data.get(agendaItem, AgendaItemId.of('i3'))).toMatchObject({ recorded: true });
  });

  it('is `undefined` where it is not there or may not be seen', async () => {
    const data = backendOf().dataFor(anna);

    expect(await data.get(meeting, MeetingId.of('m9'))).toBeUndefined();
    expect(await data.get(meeting, MeetingId.of('m5'))).toBeUndefined();
  });

  it('brings the related records along that are asked for', async () => {
    const data = backendOf().dataFor(anna);
    const found = await data.get(membership, 'ms3' as never, {
      include: { board: ['name'], person: ['name', 'boards'] },
    });

    expect(found?.related).toEqual({
      board: { id: 'b2', name: 'Audit committee' },
      person: { id: 'ben', name: 'Ben', boards: ['b2', 'b1'] },
    });

    const one = await data.get(person, PersonId.of('ben'), { include: { boards: ['name'], organization: ['name'] } });

    expect(one?.related.boards.map(({ name }) => name)).toEqual(['Audit committee', 'Supervisory board']);
    expect(one?.related.organization?.name).toBe('Acme');
  });
});

describe('a query', () => {
  const find = (query: Parameters<Data['find']>[1]) =>
    (backendOf().dataFor(admin) as unknown as Data).find(meeting, query).then(idsOf);

  it('has conditions by field and by path, all of which hold', async () => {
    expect(await find({ where: { title: 'Budget' } })).toEqual(['m1']);
    expect(await find({ where: { title: { contains: 'bUD' } } })).toEqual(['m1']);
    expect(await find({ where: { title: { in: ['Audit', 'Staff'] } } })).toEqual(['m4', 'm5']);
    expect(await find({ where: { 'board.name': { contains: 'audit' } } })).toEqual(['m4']);
    expect(await find({ where: { board: 'b1', duration: { min: 45, max: 45 } } })).toEqual(['m1']);
    expect(await find({ where: { duration: { max: 0 }, board: 'b1' } })).toEqual(['m2', 'm3']);
    expect(await find({ where: { start: Temporal.PlainDateTime.from('2027-02-01T10:00') } })).toEqual(['m1']);
    expect(await find({ where: { start: { min: Temporal.PlainDateTime.from('2027-02-01T10:00') } } })).toEqual([
      'm1',
      'm4',
    ]);
    expect(await find({ where: { start: { min: today }, board: 'b1' } })).toEqual(['m1', 'm2']);
    expect(await find({ where: { start: { max: today } } })).toEqual(['m3', 'm5']);
  });

  it('combines conditions, the filters among them', async () => {
    expect(await find({ where: or({ status: 'cancelled' }, { 'status.minutes': 'draft' }) })).toEqual(['m3', 'm5']);
    expect(await find({ where: not({ board: 'b1' }) })).toEqual(['m4', 'm5']);
    expect(await find({ where: and({ attendee: 'ben' }, not({ status: 'planned' })) })).toEqual(['m3']);
    expect(await find({ where: or(and({ board: 'b1' }, { title: 'Budget' }), not({ attendee: 'ben' })) }))
      .toEqual(['m1', 'm5']);
  });

  it('refuses what no query asks', async () => {
    await expect(find({ where: exists(membership, {}) as never })).rejects.toThrow('filter');
    await expect(find({ where: { title: { not: 'Budget', in: ['Audit'] } } })).rejects.toThrow('one thing at a time');
    await expect(find({ where: { title: { min: today } } })).rejects.toThrow('today');
  });

  it('asks for a state by its name, and for its fields only in it', async () => {
    expect(await find({ where: { status: 'planned' } })).toEqual(['m1', 'm2', 'm4']);
    expect(await find({ where: { 'status.minutes': 'draft' } })).toEqual(['m3']);
    expect(await find({ where: { status: { in: ['held', 'cancelled'] } } })).toEqual(['m3', 'm5']);
  });

  it('asks for any other value, also none', async () => {
    expect(await find({ where: { status: { not: 'planned' } } })).toEqual(['m3', 'm5']);
    expect(await find({ where: { 'status.minutes': { not: 'draft' } } })).toEqual(['m1', 'm2', 'm4', 'm5']);
    expect(await find({ where: { location: { not: 'Room 2' }, status: 'planned' } })).toEqual(['m1', 'm2']);
  });

  it('asks for an empty field', async () => {
    const data = backendOf().dataFor(admin);

    expect(idsOf(await data.find(person, { where: { organization: { empty: true } } }))).toEqual(['carla']);
    expect(idsOf(await data.find(person, { where: { organization: { empty: false } } }))).toEqual(['anna', 'ben']);
    expect(idsOf(await data.find(organization, { where: { 'address.city': 'Berlin' } }))).toEqual(['o1']);
    expect(idsOf(await data.find(person, { where: { roles: 'chair', boards: BoardId.of('b2') } }))).toEqual([
      'anna',
      'ben',
    ]);
  });

  it('has the entity\'s filters', async () => {
    expect(await find({ where: { attendee: 'carla' } })).toEqual(['m5']);
    expect(await find({ where: { attendee: 'ben', status: 'planned' } })).toEqual(['m1', 'm2', 'm4']);
    await expect(find({ where: { attendee: 1 } })).rejects.toThrow('no value of the filter "attendee"');
  });

  it('finds each word of a text in the search fields, also of related records', async () => {
    expect(await find({ search: 'supervisory bud' })).toEqual(['m1']);
    expect(await find({ search: '  ' })).toHaveLength(5);
    await expect(backendOf().dataFor(admin).find(board, { search: 'x' })).rejects.toThrow('has no `search`');
  });

  it('is sorted, an empty value last in both directions', async () => {
    const data = backendOf().dataFor(admin);

    expect(await find({ sort: 'start' })).toEqual(['m3', 'm5', 'm2', 'm1', 'm4']);
    expect(await find({ sort: [{ by: 'board.name', direction: 'desc' }, 'start'] })).toEqual([
      'm5',
      'm3',
      'm2',
      'm1',
      'm4',
    ]);
    expect(idsOf(await data.find(person, { sort: 'organization.name' }))).toEqual(['anna', 'ben', 'carla']);
    expect(idsOf(await data.find(person, { sort: [{ by: 'organization.name', direction: 'desc' }] }))).toEqual([
      'anna',
      'ben',
      'carla',
    ]);
    // A choice by its list, a state too.
    expect(idsOf(await data.find(membership))).toEqual(['ms1', 'ms3', 'ms5', 'ms4', 'ms2']);
    expect(await find({ sort: 'status' })).toEqual(['m1', 'm2', 'm4', 'm3', 'm5']);
  });

  it('gives a page, and the number of all', async () => {
    const page = await backendOf().dataFor(admin).find(meeting, { sort: 'start', page: { offset: 1, limit: 2 } });

    expect(idsOf(page)).toEqual(['m5', 'm2']);
    expect(page.total).toBe(5);
  });

  it('refuses what a function works out, an unknown path and an unknown condition', async () => {
    await expect(find({ sort: 'end' })).rejects.toThrow('worked out by a function');
    await expect(find({ where: { end: { empty: true } } })).rejects.toThrow('worked out by a function');
    await expect(find({ where: { titel: 'x' } })).rejects.toThrow('has no field "titel"');
    await expect(find({ where: { title: { containz: 'x' } as never } })).rejects.toThrow('no condition "containz"');
    await expect(find({ where: { title: undefined as never } })).rejects.toThrow('is undefined');
  });

  it('ends when it is aborted', async () => {
    const signal = AbortSignal.abort();

    await expect(backendOf().dataFor(admin).find(meeting, {}, signal)).rejects.toThrow();
  });
});

describe('the choices of a relation', () => {
  it('are those the description allows, with the shown fields only', async () => {
    const data = backendOf().dataFor(anna);

    expect(
      await data.choices(agendaItem, 'presenter', { values: { meeting: MeetingId.of('m1') }, show: ['name'] }),
    ).toEqual({ records: [{ id: 'anna', name: 'Anna' }, { id: 'ben', name: 'Ben' }], total: 2 });

    const sections = await data.choices(agendaItem, 'section', {
      values: { meeting: MeetingId.of('m1') },
      show: ['title'],
      search: 'fin',
    });

    expect(sections.records).toEqual([{ id: 's1', title: 'Finance' }]);
  });

  it('offer an edited record what it has already', async () => {
    const data = backendOf().dataFor(anna);
    const values = { board: BoardId.of('b1') };
    const offered = async (id?: string) =>
      idsOf(
        await data.choices(membership, 'person', {
          values,
          show: ['name'],
          ...(id === undefined ? {} : { id: id as never }),
        }),
      );

    expect(await offered()).toEqual(['carla']);
    expect(await offered('ms2')).toEqual(['ben', 'carla']);
  });
});

it('shows each user their own records', async () => {
  const backend = backendOf();

  expect(idsOf(await backend.dataFor(ben).find(meeting))).toEqual(['m1', 'm2', 'm3', 'm4']);
  expect((await backend.dataFor(ben).find(meeting)).total).toBe(4);
  expect(idsOf(await backend.dataFor(admin).find(meeting))).toHaveLength(5);
});

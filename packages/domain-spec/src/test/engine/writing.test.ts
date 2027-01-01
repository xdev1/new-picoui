import { describe, expect, it } from 'vitest';

import type { Rule } from '../../main/engine/index.js';
import { DataError, defineEngine, engineFor, inMemory, QueryError, seed } from '../../main/engine/index.js';
import type { WriteResult } from '../../main/index.js';
import {
  belongsTo,
  boolean,
  choice,
  defineDomain,
  defineModel,
  domainFor,
  entity,
  exists,
  group,
  id,
  list,
  longText,
  number,
  oneOf,
  text,
} from '../../main/index.js';
import {
  AgendaItemId,
  AgendaSectionId,
  agendaItem,
  agendaSection,
  approveMinutes,
  BoardId,
  board,
  cancel,
  domain,
  MeetingId,
  markHeld,
  meeting,
  membership,
  OrganizationId,
  organization,
  PersonId,
  person,
  recordMinutes,
} from '../board-manager.js';
import type { User } from './board-manager-engine.js';
import { access, admin, anna, backendOf, ben, handlers, seeds, times } from './board-manager-engine.js';

const [m1, m3] = [MeetingId.of('m1'), MeetingId.of('m3')];
const start = Temporal.PlainDateTime.from('2027-04-01T10:00');

function valueOf<V>(result: WriteResult<V>): V {
  if (!result.ok) {
    throw new DataError(result.error);
  }

  return result.value;
}

const problemsOf = (result: WriteResult<unknown>) =>
  result.ok || result.error.kind !== 'invalid'
    ? result
    : result.error.problems.map(({ field, code }) => `${field} ${code}`);

const agendaOf = async (data: Pick<ReturnType<ReturnType<typeof backendOf>['dataFor']>, 'find'>, id: MeetingId = m1) =>
  (await data.find(agendaItem, { where: { meeting: id } })).records.map(({ title }) => title);

type MeetingId = typeof m1;

describe('a new record', () => {
  it('has its defaults, and what the rules bring along', async () => {
    const data = backendOf().dataFor(anna);
    const created = valueOf(await data.create(meeting, { board: BoardId.of('b1'), title: 'New', start }));

    expect(created).toMatchObject({
      location: 'Board room, headquarters',
      status: { is: 'planned' },
      items: 3,
      duration: 20,
    });
    expect(await agendaOf(data, created.id)).toEqual([
      'Opening and adoption of the agenda',
      'Approval of the minutes of the last meeting',
      'Any other business',
    ]);
    expect((await data.find(agendaItem, { where: { meeting: created.id } })).records[0]?.presenter).toBe('anna');
  });

  it('is empty where that is said, also with a default', async () => {
    const data = backendOf().dataFor(anna);
    const created = await data.create(meeting, { board: BoardId.of('b1'), title: 'New', start, location: undefined });

    expect(valueOf(created)).not.toHaveProperty('location');
  });

  it('gets what only the engine sets', async () => {
    const data = backendOf().dataFor(anna);
    const values = { board: BoardId.of('b1'), person: PersonId.of('carla') };

    expect(valueOf(await data.create(membership, values))).toMatchObject({
      role: 'member',
      since: Temporal.PlainDate.from('2027-01-10'),
    });
    expect(
      problemsOf(await data.create(membership, { ...values, since: Temporal.PlainDate.from('2020-01-01') } as never)),
    )
      .toEqual(['since readOnly']);
  });

  it('names what is wrong, and changes nothing then', async () => {
    const data = backendOf().dataFor(admin);
    const values = { board: BoardId.of('b1'), title: '', start: start.with({ hour: 3 }) };

    expect(problemsOf(await data.create(meeting, values))).toEqual(['title required']);
    expect(problemsOf(await data.create(meeting, { ...values, title: 'x' }))).toEqual(['start notAtNight']);
    expect(problemsOf(await data.create(meeting, { ...values, start: undefined } as never))).toEqual([
      'title required',
      'start required',
    ]);
    expect(problemsOf(await data.create(meeting, { ...values, title: 'x', start, board: BoardId.of('b9') }))).toEqual([
      'board notFound',
    ]);
    expect(problemsOf(await data.create(meeting, { ...values, start: 'x', items: 3 } as never))).toEqual([
      'start type',
      'items readOnly',
    ]);
    expect((await data.find(meeting)).total).toBe(5);
  });

  it('is refused with a unique value again, or as a pair that is there', async () => {
    const data = backendOf().dataFor(admin);

    expect(problemsOf(await data.create(organization, { name: 'Acme', address: {} } as never))).toEqual([
      'name unique',
    ]);
    expect(problemsOf(await data.create(membership, { board: BoardId.of('b1'), person: PersonId.of('ben') }))).toEqual([
      'person unique',
    ]);
  });
});

describe('a change', () => {
  it('changes only what it names, and has another version', async () => {
    const data = backendOf().dataFor(anna);
    const before = await data.get(meeting, m1);
    const after = valueOf(await data.update(meeting, m1, { title: 'Budget 2028' }));

    expect(after).toMatchObject({ title: 'Budget 2028', location: 'Board room, headquarters' });
    expect(after.version).not.toBe(before?.version);
    expect(valueOf(await data.update(meeting, m1, { location: undefined }))).not.toHaveProperty('location');
  });

  it('is none where all stays the same', async () => {
    const data = backendOf().dataFor(anna);
    const before = await data.get(meeting, m1);
    const after = valueOf(await data.update(meeting, m1, { title: 'Budget', status: { is: 'planned' } } as never));

    expect(after.version).toBe(before?.version);
  });

  it('is a conflict when somebody else was faster', async () => {
    const data = backendOf().dataFor(anna);
    const { version = '' } = await data.get(meeting, m1) ?? {};

    valueOf(await data.update(meeting, m1, { title: 'A' }, { version }));

    expect(await data.update(meeting, m1, { title: 'B' }, { version })).toEqual({
      ok: false,
      error: { kind: 'conflict' },
    });
  });

  it('sets no read-only and no computed field', async () => {
    const data = backendOf().dataFor(anna);

    expect(problemsOf(await data.update(meeting, m1, { status: { is: 'cancelled', reason: 'x' } } as never))).toEqual([
      'status readOnly',
    ]);
    expect(problemsOf(await data.update(meeting, m1, { items: 5 } as never))).toEqual(['items readOnly']);
  });

  it('points only where the choices allow, asked when they change', async () => {
    const backend = backendOf();
    const data = backend.dataFor(admin);
    const i1 = AgendaItemId.of('i1');

    expect(problemsOf(await data.update(agendaItem, i1, { presenter: PersonId.of('carla') }))).toEqual([
      'presenter choice',
    ]);

    // Anna leaves the board: her item can still be edited.
    valueOf(await data.remove(membership, ['ms1' as never]));
    valueOf(await data.update(agendaItem, i1, { title: 'Welcome' }));

    expect(problemsOf(await data.update(agendaItem, i1, { meeting: MeetingId.of('m2') }))).toEqual([
      'presenter choice',
    ]);
  });

  it('keeps two that are made at once', async () => {
    const data = backendOf().dataFor(anna);

    await Promise.all([
      data.update(meeting, m1, { title: 'A' }),
      data.update(meeting, m1, { location: 'B' }),
    ]);

    expect(await data.get(meeting, m1)).toMatchObject({ title: 'A', location: 'B' });
  });
});

describe('records with an order', () => {
  const add = { meeting: m1, title: 'New' };

  it('go before the last item, or to their section\'s end', async () => {
    const data = backendOf().dataFor(anna);

    valueOf(await data.create(agendaItem, add));
    expect(await agendaOf(data)).toEqual(['Opening', 'Numbers', 'New', 'Any other business']);

    valueOf(await data.update(agendaItem, AgendaItemId.of('i1'), { section: AgendaSectionId.of('s1') }));
    expect(await agendaOf(data)).toEqual(['Numbers', 'Opening', 'New', 'Any other business']);
  });

  it('are moved, also with a change in one step, and keep their version', async () => {
    const data = backendOf().dataFor(anna);
    const [i1, i2, i3] = ['i1', 'i2', 'i3'].map((each) => AgendaItemId.of(each)) as [never, never, never];
    const before = await data.get(agendaItem, i3);

    valueOf(await data.move(agendaItem, i3, { before: i1 }));
    expect(await agendaOf(data)).toEqual(['Any other business', 'Opening', 'Numbers']);
    expect((await data.get(agendaItem, i3))?.version).toBe(before?.version);

    valueOf(await data.move(agendaItem, i1, { before: i2, changes: { section: AgendaSectionId.of('s1') } }));
    expect(await agendaOf(data)).toEqual(['Any other business', 'Opening', 'Numbers']);
    expect((await data.get(agendaItem, i1))?.section).toBe('s1');
  });

  it('are not moved to another parent, nor without an order', async () => {
    const data = backendOf().dataFor(admin);
    const other = valueOf(await data.create(agendaItem, { meeting: MeetingId.of('m4'), title: 'x' }));

    expect(await data.move(agendaItem, AgendaItemId.of('i1'), { after: other.id })).toMatchObject({
      error: { kind: 'notFound' },
    });
    await expect(data.move(meeting, m1, { before: m3 })).rejects.toThrow('has no `order`');
  });
});

describe('a record that is deleted', () => {
  it('takes along what belongs to it, and is emptied where it was named', async () => {
    const data = backendOf().dataFor(admin);

    valueOf(await data.remove(agendaSection, [AgendaSectionId.of('s1')]));
    expect(await data.get(agendaItem, AgendaItemId.of('i2'))).not.toHaveProperty('section');
    // The rule of a changed section: before the last item.
    expect(await agendaOf(data)).toEqual(['Opening', 'Numbers', 'Any other business']);

    valueOf(await data.remove(person, [PersonId.of('anna')]));
    expect(await data.get(agendaItem, AgendaItemId.of('i1'))).not.toHaveProperty('presenter');
    expect(await data.get(board, BoardId.of('b1'))).toMatchObject({ members: 1 });

    valueOf(await data.remove(board, [BoardId.of('b1')]));
    expect((await data.find(meeting)).records.map((each) => each.id)).toEqual(['m4', 'm5']);
    expect((await data.find(agendaItem)).total).toBe(0);
  });

  it('is one of several: all or none', async () => {
    const data = backendOf().dataFor(admin);

    expect(await data.remove(board, [BoardId.of('b1'), BoardId.of('b9')])).toMatchObject({
      error: { kind: 'notFound' },
    });
    expect((await data.find(board)).total).toBe(3);
  });
});

describe('an action', () => {
  it('changes the record by its handler, where it is possible', async () => {
    const data = backendOf().dataFor(anna);

    expect((await data.get(meeting, m1))?.can).toMatchObject({ cancel: true, markHeld: true, approveMinutes: false });

    valueOf(await data.run(cancel, m1, { reason: 'Nobody can come' }));

    const cancelled = await data.get(meeting, m1);

    expect(cancelled?.status).toEqual({ is: 'cancelled', reason: 'Nobody can come' });
    expect(cancelled?.can).toMatchObject({ cancel: false, markHeld: false });
    expect(await data.run(markHeld, m1)).toEqual({ ok: false, error: { kind: 'notPossible', code: 'state' } });

    valueOf(await data.run(approveMinutes, m3));
    expect((await data.get(meeting, m3))?.status).toEqual({ is: 'held', minutes: 'approved' });
  });

  it('checks its parameters', async () => {
    const data = backendOf().dataFor(anna);

    expect(problemsOf(await data.run(cancel, m1, { reason: '' }))).toEqual(['reason required']);
    expect((await data.get(meeting, m1))?.status.is).toBe('planned');
  });

  it('empties what its parameters leave empty', async () => {
    const data = backendOf().dataFor(anna);

    valueOf(await data.run(recordMinutes, AgendaItemId.of('i3'), { minutes: 'All fine' }));

    const item = await data.get(agendaItem, AgendaItemId.of('i3'));

    expect(item).toMatchObject({ minutes: 'All fine', recorded: true });
    expect(item).not.toHaveProperty('decision');
  });
});

describe('a refusal', () => {
  const none = MeetingId.of('none');
  const m2 = MeetingId.of('m2');
  // Ben is a member of the board of m1, not its chair, and none of the board of m5.
  const m5 = MeetingId.of('m5');

  const refusalOf = async (write: Promise<WriteResult<unknown>>) => {
    const result = await write.catch((error: unknown) => error);

    if (result instanceof QueryError) {
      return 'malformed';
    }

    const { ok, error } = result as { ok: false; error: { kind: string } };

    return ok ? 'none' : error.kind;
  };

  it('of a changed record is the first that applies', async () => {
    const [bens, annas] = [backendOf().dataFor(ben), backendOf().dataFor(anna)];
    const old = { version: 'old' };

    expect(await refusalOf(bens.update(meeting, none, { other: 1 } as never))).toBe('malformed');
    expect(await refusalOf(bens.update(meeting, m5, { title: '' }))).toBe('notFound');
    expect(await refusalOf(bens.update(meeting, m1, { title: '' }, old))).toBe('forbidden');
    expect(await refusalOf(annas.update(meeting, m1, { title: '' }, old))).toBe('conflict');
    expect(await refusalOf(annas.update(meeting, m1, { title: '' }))).toBe('invalid');
  });

  it('of an action is the first that applies', async () => {
    const [bens, annas] = [backendOf().dataFor(ben), backendOf().dataFor(anna)];

    expect(await refusalOf(bens.run(cancel, none, { why: 'x' } as never))).toBe('malformed');
    expect(await refusalOf(bens.run(cancel, m5, { reason: '' }))).toBe('notFound');
    // Held already, so it is not possible either.
    expect(await refusalOf(bens.run(cancel, m3, { reason: '' }))).toBe('forbidden');
    expect(await refusalOf(annas.run(cancel, m3, { reason: '' }))).toBe('notPossible');
    expect(await refusalOf(annas.run(cancel, m1, { reason: '' }))).toBe('invalid');
    // Of several: each record's own, then the parameters.
    expect(await refusalOf(annas.run(cancel, [m1, m2, m3], { reason: '' }))).toBe('notPossible');
    expect(await refusalOf(annas.run(cancel, [m1, m2], { reason: '' }))).toBe('invalid');
  });

  it('of a record that is moved or deleted is the first that applies', async () => {
    const [bens, admins] = [backendOf().dataFor(ben), backendOf().dataFor(admin)];
    const [i1, i2, i9] = ['i1', 'i2', 'i9'].map((each) => AgendaItemId.of(each)) as [never, never, never];

    expect(await refusalOf(bens.move(agendaItem, i9, { before: i1, changes: { other: 1 } as never }))).toBe(
      'malformed',
    );
    expect(await refusalOf(bens.move(agendaItem, i9, { before: i1 }))).toBe('notFound');
    expect(await refusalOf(bens.move(agendaItem, i1, { before: i2, changes: { title: '' } }))).toBe('forbidden');
    expect(await refusalOf(admins.move(agendaItem, i1, { before: i2, changes: { title: '' } }))).toBe('invalid');
    expect(await refusalOf(bens.remove(organization, [OrganizationId.of('none')]))).toBe('notFound');
    expect(await refusalOf(bens.remove(organization, [OrganizationId.of('o1')]))).toBe('forbidden');
  });

  it('of a new record is about the right first, unless its values decide', async () => {
    const [bens, admins] = [backendOf().dataFor(ben), backendOf().dataFor(admin)];
    const values = { board: BoardId.of('b1'), title: '', start };

    expect(await refusalOf(bens.create(board, { name: '', other: 1 } as never))).toBe('malformed');
    expect(await refusalOf(bens.create(board, { name: '' }))).toBe('forbidden');
    expect(await refusalOf(admins.create(board, { name: '' }))).toBe('invalid');
    // Whether he may depends on the board.
    expect(await refusalOf(bens.create(meeting, values))).toBe('invalid');
    expect(await refusalOf(bens.create(meeting, { ...values, title: 'x' }))).toBe('forbidden');
  });

  it('of a query the engine\'s own code asks wrongly is no caller\'s mistake', async () => {
    const rule = engineFor<typeof domain, User>().beforeSave(board, async ({ tx }) => {
      await tx.find(meeting, { where: { nothing: 1 } as never });

      return {};
    });
    const wrong = inMemory(defineEngine({ domain, access, handlers, rules: [rule] }), { seed: seeds, ...times });
    const asked = wrong.dataFor(admin).update(board, BoardId.of('b1'), { name: 'x' });

    await expect(asked).rejects.toThrow('nothing');
    await expect(asked).rejects.not.toBeInstanceOf(QueryError);
  });
});

describe('a small domain', () => {
  const NodeId = id('node');
  const NoteId = id('note');

  const node = entity(NodeId, {
    fields: {
      name: text({ required: true }),
      parent: belongsTo(NodeId),
      done: boolean(),
      size: number({ default: 1 }),
      address: group({ city: text(), code: text({ readOnly: true }), country: text({ default: 'DE' }) }),
      lines: list({ node: belongsTo(NodeId, { onDelete: 'cascade' }), count: number({ min: 1 }) }),
      state: oneOf({ open: {}, closed: { by: choice(['a', 'b'], { required: true }) } }, { default: 'open' }),
    },
  });
  const note = entity(NoteId, { fields: { node: belongsTo(NodeId, { onDelete: 'cascade' }), text: longText() } });
  const domain = defineDomain({ model: defineModel([node, note]), errors: ['taken', 'tooMuch'] });
  const { allow, beforeSave, onCreate, onRemove, onSave } = engineFor<typeof domain, string>();
  const everybody = allow([node, note], { read: () => true, write: () => true });
  const dataWith = (
    rules: readonly Rule<string>[] = [],
    seeds: Parameters<typeof seed<typeof node>>[1] = [],
  ) => inMemory(defineEngine({ domain, access: [everybody], rules }), { seed: [seed(node, seeds)], ...times });
  const values = { name: 'x' };

  it('tells a rule who asked for the change, also in what it brings along', async () => {
    const calls: string[] = [];
    const backend = dataWith([
      onCreate(node, async ({ record, tx, user }) => {
        calls.push(`node ${user}`);
        await tx.create(note, { node: record.id });
      }),
      onSave(note, ({ user }) => calls.push(`note ${user}`)),
    ]);

    await backend.dataFor('me').create(node, values);
    await backend.transaction((tx) => tx.create(node, values));

    expect(calls).toEqual(['node me', 'note me', 'node undefined', 'note undefined']);
  });

  it('empties every relation of a record that pointed to what is deleted, and tells its rules once', async () => {
    const TaskId = id('task');
    const task = entity(TaskId, {
      fields: {
        name: text({ required: true }),
        after: belongsTo(TaskId, { onDelete: 'clear' }),
        instead: belongsTo(TaskId, { onDelete: 'clear' }),
      },
    });
    const tasks = defineDomain({ model: defineModel([task]) });
    const of = engineFor<typeof tasks, string>();
    const told: string[] = [];
    const [a, b, c] = ['a', 'b', 'c'].map(TaskId.of) as [
      ReturnType<typeof TaskId.of>,
      ReturnType<typeof TaskId.of>,
      ReturnType<typeof TaskId.of>,
    ];
    const data = inMemory(
      defineEngine({
        domain: tasks,
        access: [of.allow(task, { read: () => true, write: () => true })],
        rules: [
          of.onSave(task, ({ record, before }) => told.push(`${record.id}: ${before?.after} ${before?.instead}`)),
        ],
      }),
      {
        seed: [seed(task, [{ id: a, name: 'A' }, { id: b, name: 'B' }, { id: c, name: 'C', after: a, instead: b }])],
        ...times,
      },
    ).dataFor('me');

    valueOf(await data.remove(task, [a, b]));

    const left = await data.get(task, c);

    expect([left?.name, left?.after, left?.instead]).toEqual(['C', undefined, undefined]);
    expect(told).toEqual(['c: a b']);
  });

  it('gives a new record what a field has without a value', async () => {
    const created = valueOf(await dataWith().dataFor('me').create(node, values));

    expect(created).toMatchObject({ done: false, size: 1, lines: [], state: { is: 'open' } });
    // A group's fields have their defaults too, where the group is not given.
    expect(created.address).toEqual({ country: 'DE' });
    expect(valueOf(await dataWith().dataFor('me').create(node, { ...values, address: { city: 'Ulm' } })).address)
      .toEqual({ city: 'Ulm' });
  });

  it('keeps a read-only field in a group', async () => {
    const data = dataWith([], [{ id: 'n1', name: 'x', address: { city: 'A', code: '1' } }]).dataFor('me');
    const n1 = NodeId.of('n1');

    expect(problemsOf(await data.update(node, n1, { address: { city: 'B' } }))).toEqual(['address.code readOnly']);
    expect(problemsOf(await data.update(node, n1, { address: { city: 'B', code: '2' } }))).toEqual([
      'address.code readOnly',
    ]);
    expect(valueOf(await data.update(node, n1, { address: { city: 'B', code: '1' } })).address).toEqual({
      city: 'B',
      code: '1',
    });
  });

  it('does not delete a record others hold', async () => {
    const n1 = NodeId.of('n1');
    const data = dataWith([], [
      { id: 'n1', name: 'a' },
      { id: 'n2', name: 'b', parent: n1 },
      { id: 'n3', name: 'c' },
      { id: 'n4', name: 'd', lines: [{ node: NodeId.of('n3'), count: 1 }] },
    ]).dataFor('me');
    const inUse = { ok: false, error: { kind: 'notPossible', code: 'inUse', params: { entity: 'node', count: 1 } } };

    expect(await data.remove(node, [n1])).toEqual(inUse);
    // Within a list it holds it, whatever its `onDelete`.
    expect(await data.remove(node, [NodeId.of('n3')])).toEqual(inUse);
    // Both at once.
    expect(await data.remove(node, [n1, NodeId.of('n2')])).toMatchObject({ ok: true });
  });

  it('tells who may not delete a record nothing of those that hold it', async () => {
    const mine = allow([node, note], { read: () => true, write: ({ user }) => user === 'me' });
    const n1 = NodeId.of('n1');
    const backend = inMemory(defineEngine({ domain, access: [mine] }), {
      seed: [seed(node, [{ id: 'n1', name: 'a' }, { id: 'n2', name: 'b', parent: n1 }])],
      ...times,
    });

    expect(await backend.dataFor('you').remove(node, [n1])).toMatchObject({ error: { kind: 'forbidden' } });
    expect(await backend.dataFor('me').remove(node, [n1])).toMatchObject({ error: { kind: 'notPossible' } });
  });

  it('lets a rule set values before the save, in the same write', async () => {
    const calls: string[] = [];
    const data = dataWith([
      beforeSave(node, ({ values, before, user }) => {
        calls.push(`before ${before?.name} ${values.name}`);

        return before === undefined
          ? { address: { city: 'A', code: user ?? '' } }
          : values.name === 'same'
          ? undefined
          : { size: (values.size ?? 0) + 1 };
      }),
      onSave(node, ({ record }) => calls.push(`save ${record.name} ${record.size}`)),
    ]).dataFor('me');
    const created = valueOf(await data.create(node, values));

    // A read-only field, by the rule; one version, one save.
    expect(created.address).toEqual({ city: 'A', code: 'me' });

    const changed = valueOf(await data.update(node, created.id, { name: 'y' }));

    expect(changed.size).toBe(2);
    expect(calls).toEqual(['before undefined x', 'save x 1', 'before x y', 'save y 2']);
  });

  it('checks what a rule before the save gives, and refuses with it', async () => {
    const wrong = dataWith([beforeSave(node, () => ({ size: 'big' as never }))]).dataFor('me');
    const refusing = dataWith([beforeSave(node, ({ reject }) => reject('name', 'taken'))]).dataFor('me');

    expect(problemsOf(await wrong.create(node, values))).toEqual(['size type']);
    expect(problemsOf(await refusing.create(node, values))).toEqual(['name taken']);
    expect((await refusing.find(node)).total).toBe(0);
  });

  it('undoes all when a rule refuses, also where another one caught it', async () => {
    const refuse = onCreate(note, ({ reject }) => reject('text', 'tooMuch', { max: 1 }));
    const first = onCreate(node, async ({ record, tx }) => {
      await tx.create(note, { node: record.id }).catch(() => {});
    });
    const data = dataWith([first, refuse]).dataFor('me');

    expect(await data.create(node, values)).toEqual({
      ok: false,
      error: { kind: 'invalid', problems: [{ field: 'text', code: 'tooMuch', params: { max: 1 } }] },
    });
    expect((await data.find(node)).total).toBe(0);
  });

  it('calls the rules in their order, with the record before', async () => {
    const calls: string[] = [];
    const data = dataWith([
      onSave(node, ({ record, before }) => calls.push(`save ${before?.name} ${record.name}`)),
      onCreate(node, ({ record }) => calls.push(`create ${record.name}`)),
      onRemove(node, async ({ record, tx }) => {
        calls.push(`remove ${record.name}, notes ${(await tx.find(note)).total}`);
      }),
      onRemove(note, () => calls.push('remove note')),
    ]).dataFor('me');
    const { id: nodeId } = valueOf(await data.create(node, values));

    valueOf(await data.create(note, { node: nodeId }));
    valueOf(await data.update(node, nodeId, { name: 'y' }));
    valueOf(await data.remove(node, [nodeId]));

    expect(calls).toEqual(['save undefined x', 'create x', 'save x y', 'remove y, notes 1', 'remove note']);
    expect((await data.find(note)).total).toBe(0);
  });

  it('lets a rule free what holds a record', async () => {
    const data = dataWith([
      onRemove(node, async ({ record, tx }) => {
        const { records } = await tx.find(node, { where: { parent: record.id } });

        for (const each of records) {
          await tx.update(node, each.id, { parent: undefined });
        }
      }),
    ], [{ id: 'n1', name: 'a' }, { id: 'n2', name: 'b', parent: NodeId.of('n1') }]).dataFor('me');

    expect(await data.remove(node, [NodeId.of('n1')])).toMatchObject({ ok: true });
    expect((await data.find(node)).records.map(({ name }) => name)).toEqual(['b']);
  });

  it('ends rules that call each other without end, and names them', async () => {
    const data = dataWith([
      onSave(node, async ({ record, tx }) => {
        await tx.update(node, record.id, { size: (record.size ?? 0) + 1 });
      }),
    ]).dataFor('me');

    await expect(data.create(node, values)).rejects.toThrow('call each other without end: save node → save node');
    expect((await data.find(node)).total).toBe(0);
  });

  it('is told when a rule did not wait for its change', async () => {
    let late: Promise<unknown> = Promise.resolve();
    const data = dataWith([
      onCreate(node, ({ tx }) => {
        late = new Promise((resolve) => setTimeout(resolve)).then(() => tx.create(note, {})).catch((error) => error);
      }),
    ]).dataFor('me');

    valueOf(await data.create(node, values));

    expect(String(await late)).toContain('The transaction is over');
  });

  it('goes on after a rule with a bug', async () => {
    const data = dataWith([
      onCreate(node, ({ record }) => {
        if (record.name === 'bug') {
          throw new TypeError('a bug');
        }
      }),
    ]).dataFor('me');

    await expect(data.create(node, { name: 'bug' })).rejects.toThrow('a bug');
    valueOf(await data.create(node, values));
    expect((await data.find(node)).total).toBe(1);
  });

  it('has transactions for the engine\'s own code', async () => {
    const backend = dataWith();
    const created = await backend.transaction((tx) => tx.create(node, { ...values, address: { code: '1' } }));

    expect(created.address).toEqual({ code: '1' });
    await expect(backend.transaction((tx) => tx.get(node, NodeId.of('n9')))).rejects.toThrow(DataError);
  });

  it('refuses first records that are wrong, with whatever is asked first', async () => {
    const first = (seeds: Parameters<typeof dataWith>[1]) => dataWith([], seeds).transaction(async () => undefined);

    await expect(first([{ id: 'n1', name: '' }])).rejects.toThrow('name required');
    await expect(first([{ name: 'a', parent: NodeId.of('n9') }])).rejects.toThrow('parent notFound');
    await expect(first([{ id: 'n1', name: 'a' }, { id: 'n1', name: 'b' }])).rejects.toThrow('have the id "n1"');
  });

  it('has no filter named like a field', () => {
    const model = defineModel([node, note]);
    const wrong = domainFor(model).filter(node, 'name', NodeId, ({ own }) => exists(note, { node: own('id') }));

    expect(() => defineDomain({ model, filters: [wrong] })).toThrow('named like a field');
  });
});

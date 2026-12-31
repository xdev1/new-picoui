import { describe, expect, it } from 'vitest';

import { defineEngine, engineFor, inMemory, seed } from '../../main/engine/index.js';
import type { ValueOf } from '../../main/index.js';
import {
  and,
  belongsTo,
  boolean,
  computed,
  defineDomain,
  defineModel,
  derived,
  domainFor,
  entity,
  exists,
  file,
  id,
  not,
  number,
  or,
  provided,
  sum,
  text,
  through,
} from '../../main/index.js';
import {
  AgendaItemId,
  agendaItem,
  BoardId,
  board,
  cancel,
  document,
  MeetingId,
  meeting,
  organization,
  recordMinutes,
} from '../board-manager.js';
import { admin, anna, backendOf, ben } from './board-manager-engine.js';

const forbidden = { ok: false, error: { kind: 'forbidden' } };
const notFound = { ok: false, error: { kind: 'notFound' } };
const m1 = MeetingId.of('m1');

describe('the rights of the board manager', () => {
  it('come with each record', async () => {
    const backend = backendOf();
    const rights = { update: true, remove: true, locked: [], cancel: true, markHeld: true, approveMinutes: false };

    expect((await backend.dataFor(anna).get(meeting, m1))?.can).toEqual(rights);
    expect((await backend.dataFor(ben).get(meeting, m1))?.can).toEqual({
      ...rights,
      update: false,
      remove: false,
      cancel: false,
      markHeld: false,
    });
  });

  it('are kept by the engine', async () => {
    const data = backendOf().dataFor(ben);

    expect(await data.update(meeting, m1, { title: 'x' })).toEqual(forbidden);
    expect(await data.remove(meeting, [m1])).toEqual(forbidden);
    expect(await data.run(cancel, m1, { reason: 'x' })).toEqual(forbidden);
    expect(await data.update(board, BoardId.of('b1'), { name: 'x' })).toEqual(forbidden);
    // One he may not see is not there.
    expect(await data.update(meeting, MeetingId.of('m5'), { title: 'x' })).toEqual(notFound);
    expect(await data.run(cancel, MeetingId.of('m5'), { reason: 'x' })).toEqual(notFound);
  });

  it('hold for the record as it is after the change, too', async () => {
    const data = backendOf().dataFor(ben);

    expect(await data.update(meeting, MeetingId.of('m4'), { board: BoardId.of('b1') })).toEqual(forbidden);
    expect(
      await data.create(meeting, {
        board: BoardId.of('b1'),
        title: 'x',
        start: Temporal.PlainDateTime.from('2027-04-01T10:00'),
      }),
    ).toEqual(forbidden);
    expect(await data.update(meeting, MeetingId.of('m4'), { title: 'x' })).toMatchObject({ ok: true });
  });

  it('are the meeting\'s for its agenda', async () => {
    const backend = backendOf();
    const i1 = AgendaItemId.of('i1');

    expect((await backend.dataFor(anna).get(agendaItem, i1))?.can).toMatchObject({ update: true, recordMinutes: true });
    expect((await backend.dataFor(ben).get(agendaItem, i1))?.can).toMatchObject({
      update: false,
      recordMinutes: false,
    });
    expect(await backend.dataFor(ben).run(recordMinutes, i1, {})).toEqual(forbidden);
    expect(await backend.dataFor(ben).create(agendaItem, { meeting: m1, title: 'x' })).toEqual(forbidden);
  });

  it('say whether one like those asked for can be created', async () => {
    const data = backendOf().dataFor(ben);
    const can = async (where: Parameters<typeof data.find<typeof meeting>>[1]) => (await data.find(meeting, where)).can;

    expect(await can({})).toEqual({ create: true });
    expect(await can({ where: { board: BoardId.of('b2') } })).toEqual({ create: true });
    expect(await can({ where: { board: BoardId.of('b1') } })).toEqual({ create: false });
    expect((await data.find(agendaItem, { where: { meeting: m1 } })).can.create).toBe(false);
    expect((await data.find(agendaItem, { where: { meeting: MeetingId.of('m4') } })).can.create).toBe(true);
    expect((await data.find(organization)).can.create).toBe(false);
  });

  it('say it also by the record it will belong to', async () => {
    const ListId = id('list');
    const EntryId = id('entry');
    const list = entity(ListId, { fields: { state: text() } });
    const entry = entity(EntryId, { fields: { list: belongsTo(ListId, { required: true }) } });
    const own = defineDomain({ model: defineModel([list, entry]), timeZone: 'UTC' });
    const { allow } = engineFor<typeof own, object>();
    const backend = inMemory(
      defineEngine({
        domain: own,
        handlers: [],
        rules: [],
        access: [
          allow(list, { read: () => true, write: () => true }),
          allow(entry, { read: () => true, write: () => ({ 'list.state': { not: 'closed' } }) }),
        ],
      }),
      { seed: [seed(list, [{ id: 'l1' }, { id: 'l2', state: 'closed' }])] },
    );
    const data = backend.dataFor({});
    const canCreate = async (each: string) => (await data.find(entry, { where: { list: ListId.of(each) } })).can.create;

    expect(await canCreate('l1')).toBe(true);
    expect(await canCreate('l2')).toBe(false);
    expect(await data.create(entry, { list: ListId.of('l1') })).toMatchObject({ ok: true });
    expect(await data.create(entry, { list: ListId.of('l2') })).toEqual(forbidden);
  });

  it('are each change\'s own, where it has one', async () => {
    const NoteId = id('note');
    const note = entity(NoteId, { fields: { owner: text({ required: true }), text: text() } });
    const own = defineDomain({ model: defineModel([note]), timeZone: 'UTC' });
    const { allow } = engineFor<typeof own, { name: string; isAdmin?: boolean }>();
    const backend = inMemory(
      defineEngine({
        domain: own,
        access: [
          allow(note, {
            read: () => true,
            write: ({ user }) => ({ owner: user.name }),
            create: () => true,
            remove: ({ user }) => user.isAdmin === true,
          }),
        ],
      }),
      { seed: [seed(note, [{ id: 'n1', owner: 'ann' }])] },
    );
    const n1 = NoteId.of('n1');
    const [ann, bob, admin] = [{ name: 'ann' }, { name: 'bob' }, { name: 'root', isAdmin: true }].map(backend.dataFor);

    expect((await ann?.get(note, n1))?.can).toMatchObject({ update: true, remove: false });
    expect((await admin?.get(note, n1))?.can).toMatchObject({ update: false, remove: true });
    expect((await bob?.find(note, { where: { owner: 'ann' } }))?.can.create).toBe(true);
    expect(await bob?.create(note, { owner: 'ann' })).toMatchObject({ ok: true });
    expect(await bob?.update(note, n1, { text: 'x' })).toEqual(forbidden);
    expect(await ann?.remove(note, [n1])).toEqual(forbidden);
    expect(await admin?.remove(note, [n1])).toMatchObject({ ok: true });
  });

  it('are combined, and ask for other records', async () => {
    const NoteId = id('note');
    const ShareId = id('share');
    const note = entity(NoteId, { fields: { owner: text({ required: true }), state: text() } });
    const share = entity(ShareId, {
      fields: { note: belongsTo(NoteId, { required: true, onDelete: 'cascade' }), reader: text({ required: true }) },
    });
    const own = defineDomain({ model: defineModel([note, share]), timeZone: 'UTC' });
    const { allow } = engineFor<typeof own, { name: string }>();
    const backend = inMemory(
      defineEngine({
        domain: own,
        access: [
          allow(note, {
            read: ({ user, own: field }) =>
              or(
                { owner: user.name },
                and(exists(share, { note: field('id'), reader: user.name }), not({ state: 'draft' })),
              ),
            write: ({ user }) => ({ owner: user.name }),
          }),
          allow(share, { as: 'note' }),
        ],
      }),
      {
        seed: [
          seed(note, [{ id: 'n1', owner: 'ann' }, { id: 'n2', owner: 'ann', state: 'draft' }, {
            id: 'n3',
            owner: 'bo',
          }]),
          seed(share, [{ note: NoteId.of('n1'), reader: 'bo' }, { note: NoteId.of('n2'), reader: 'bo' }]),
        ],
      },
    );
    const seenBy = async (name: string) =>
      (await backend.dataFor({ name }).find(note)).records.map(({ id: each }) => each);

    expect(await seenBy('ann')).toEqual(['n1', 'n2']);
    expect(await seenBy('bo')).toEqual(['n1', 'n3']);
    expect(await seenBy('cy')).toEqual([]);
    expect(await backend.dataFor({ name: 'bo' }).update(note, NoteId.of('n1'), { state: 'x' })).toEqual(forbidden);
  });

  it('do not hold back what the rules do', async () => {
    const created = await backendOf().dataFor(ben).create(meeting, {
      board: BoardId.of('b2'),
      title: 'x',
      start: Temporal.PlainDateTime.from('2027-04-01T10:00'),
    });

    expect(created).toMatchObject({ ok: true, value: { items: 3 } });
  });
});

describe('restricted fields', () => {
  const EmployeeId = id('employee');
  const DepartmentId = id('department');
  type EmployeeId = ValueOf<typeof EmployeeId>;
  type User = { id: EmployeeId; isHr: boolean };

  const department = entity(DepartmentId, {
    fields: { name: text({ required: true }), cost: computed(number({ required: true, restricted: true })) },
  });
  const employee = entity(EmployeeId, {
    fields: {
      name: text({ required: true }),
      note: text(),
      grade: number(),
      department: belongsTo(DepartmentId),
      boss: belongsTo(EmployeeId, { onDelete: 'clear' }),
      salary: number({ required: true, restricted: true }),
      yearly: computed(number()),
      bossYearly: computed(number()),
      mood: computed(text({ required: true })),
    },
  });
  const model = defineModel([department, employee]);
  const raise = domainFor(model).action(employee, 'raise', {
    params: { by: number({ required: true }) },
    when: ({ salary }) => salary !== undefined,
  });
  const domain = defineDomain({
    model,
    timeZone: 'UTC',
    formulas: [
      domainFor(model).formulas(department, { cost: sum(employee, 'department', 'salary') }),
      domainFor(model).formulas(employee, {
        yearly: derived(({ salary }) => (salary === undefined ? undefined : salary * 12)),
        bossYearly: through('boss.yearly'),
        mood: provided(),
      }),
    ],
    search: [domainFor(model).search(employee, ['name', 'salary', 'boss.name'])],
    actions: [raise],
    errors: ['negative'],
  });

  const { allow, handle, onCreate, provide } = engineFor<typeof domain, User>();
  const isHr = ({ user }: { user: User }) => user.isHr;
  const access = [
    allow(department, { read: () => true, fields: { cost: { read: isHr } } }),
    allow(employee, {
      read: ({ user }) => user.isHr || { id: { in: [user.id, EmployeeId.of('e3')] } },
      write: () => true,
      actions: { raise: () => true },
      fields: {
        salary: { read: ({ user }) => user.isHr || { id: user.id }, write: isHr },
        grade: { write: isHr },
      },
      openFields: ['name'],
    }),
  ];
  const d1 = DepartmentId.of('d1');
  const [e1, e2, e3] = ['e1', 'e2', 'e3'].map((each) => EmployeeId.of(each)) as [EmployeeId, EmployeeId, EmployeeId];
  const engine = defineEngine({
    domain,
    access,
    handlers: [
      handle(raise, ({ record, params, tx }) => tx.update(employee, record.id, { salary: record.salary + params.by })),
    ],
    // It sees everything.
    rules: [
      onCreate(employee, ({ record, reject }) => (record.salary < 0 ? reject('salary', 'negative') : undefined)),
    ],
    provided: [provide(employee, {
      mood: async ({ record, tx }) => `${record.name}, one of ${(await tx.find(employee)).total}`,
    })],
  });
  const backend = () =>
    inMemory(engine, {
      seed: [
        seed(department, [{ id: 'd1', name: 'Sales' }]),
        seed(employee, [
          { id: 'e1', name: 'Anna', salary: 100, department: d1, boss: e2 },
          { id: 'e2', name: 'Ben', salary: 200, department: d1 },
          { id: 'e3', name: 'Carla', salary: 300 },
        ]),
      ],
    });
  const own: User = { id: e1, isHr: false };
  const hr: User = { id: e2, isHr: true };

  it('are not there for who may not see them, and named', async () => {
    const data = backend().dataFor(own);
    const carla = await data.get(employee, e3);

    expect(carla).toMatchObject({ name: 'Carla', hidden: ['salary'] });
    expect(carla).not.toHaveProperty('salary');
    expect(carla).not.toHaveProperty('yearly');
    expect(await data.get(employee, e1)).toMatchObject({ salary: 100, yearly: 1200, hidden: [] });
    expect(await data.get(department, d1)).toMatchObject({ hidden: ['cost'] });
    expect(await backend().dataFor(hr).get(department, d1)).toMatchObject({ cost: 300, hidden: [] });
  });

  it('are not given away by what is made of them', async () => {
    expect(await backend().dataFor(own).get(employee, e1)).not.toHaveProperty('bossYearly');
    expect(await backend().dataFor(hr).get(employee, e1)).toMatchObject({ bossYearly: 2400 });
  });

  it('cannot be found out by a filter, a search or a sort', async () => {
    const data = backend().dataFor(own);
    const names = ({ records }: { records: readonly { name: string }[] }) => records.map(({ name }) => name);

    expect(names(await data.find(employee, { where: { salary: { min: 0 } } }))).toEqual(['Anna']);
    expect(names(await data.find(employee, { where: { salary: { empty: true } } }))).toEqual([]);
    expect(names(await data.find(employee, { search: '300' }))).toEqual([]);
    expect(names(await data.find(employee, { sort: [{ by: 'salary', direction: 'desc' }] }))).toEqual([
      'Anna',
      'Carla',
    ]);
  });

  it('are refused to who may not change them', async () => {
    const data = backend().dataFor(own);

    // Also the value it has: the answer would tell it.
    expect(await data.update(employee, e3, { salary: 300 })).toEqual(forbidden);
    expect(await data.update(employee, e1, { salary: 500 })).toEqual(forbidden);
    expect(await data.update(employee, e1, { salary: 100, note: 'x' })).toMatchObject({ ok: true });
    expect(await data.update(employee, e1, { grade: 3 })).toEqual(forbidden);
    expect((await data.get(employee, e1))?.can.locked).toEqual(['grade', 'salary']);
    expect((await data.get(employee, e3))?.can.locked).toEqual(['grade', 'salary']);
  });

  it('are the engine\'s own code\'s', async () => {
    const all = backend();
    const data = all.dataFor(own);

    expect(await data.run(raise, e1, { by: 5 })).toMatchObject({ ok: true });
    // `when` runs with what the user sees, as in the views.
    expect(await data.run(raise, e3, { by: 5 })).toEqual({ ok: false, error: { kind: 'notPossible', code: 'state' } });
    expect(await all.transaction((tx) => tx.get(employee, e1))).toMatchObject({ salary: 105, yearly: 1260 });
  });

  it('leave open fields to everybody, where another record names theirs', async () => {
    const data = backend().dataFor(own);

    expect(await data.get(employee, e2)).toBeUndefined();
    expect((await data.get(employee, e1, { include: { boss: ['name'] } }))?.related.boss).toEqual({
      id: 'e2',
      name: 'Ben',
    });
    expect((await data.get(employee, e1, { include: { boss: ['name', 'note'] } }))?.related.boss).toBeUndefined();
    expect((await data.find(employee, { where: { 'boss.name': 'Ben' } })).total).toBe(1);
    expect((await data.find(employee, { where: { 'boss.note': { empty: true } } })).total).toBe(1);
    expect((await data.choices(employee, 'boss', { values: {}, show: ['name'] })).total).toBe(3);
    expect((await data.choices(employee, 'boss', { values: {}, show: ['note'] })).total).toBe(2);
    expect(await data.update(employee, e3, { boss: e2 })).toMatchObject({ ok: true });
  });

  it('are beside values the engine provides', async () => {
    const data = backend().dataFor(own);

    expect(await data.get(employee, e1)).toMatchObject({ mood: 'Anna, one of 3' });
    await expect(data.find(employee, { sort: 'mood' })).rejects.toThrow('worked out by a function');
  });
});

describe('an action', () => {
  const NoteId = id('note');
  const note = entity(NoteId, { fields: { text: text({ required: true }), done: boolean() } });
  const model = defineModel([note]);
  const { action } = domainFor(model);
  const copy = action(note, 'copy', { result: { copy: belongsTo(NoteId, { required: true }) } });
  const finish = action(note, 'finish', { when: ({ done }) => !done });
  const load = action(note, 'load', {
    on: 'entity',
    params: { count: number({ required: true }) },
    result: { made: number({ required: true }) },
  });
  const domain = defineDomain({ model, timeZone: 'UTC', actions: [copy, finish, load] });
  const { allow, handle } = engineFor<typeof domain, { name: string }>();
  const handlers = [
    handle(copy, async ({ record, tx }) => ({ copy: (await tx.create(note, { text: record.text })).id })),
    handle(finish, ({ record, tx }) => tx.update(note, record.id, { done: true })),
    handle(load, async ({ params: { count }, tx }) => {
      for (let index = 0; index < count; index += 1) {
        await tx.create(note, { text: `note ${index}` });
      }

      return { made: count };
    }),
  ];
  const isAdmin = ({ user }: { user: { name: string } }) => user.name === 'admin';
  const backendOf = (given = handlers) =>
    inMemory(
      defineEngine({
        domain,
        handlers: given,
        access: [allow(note, {
          read: () => true,
          write: () => true,
          actions: {
            copy: () => true,
            finish: () => true,
            load: isAdmin,
          },
        })],
      }),
      { seed: [seed(note, [{ id: 'n1', text: 'a' }, { id: 'n2', text: 'b' }, { id: 'n3', text: 'c', done: true }])] },
    );
  const [n1, n2, n3] = ['n1', 'n2', 'n3'].map(NoteId.of) as [NoteId, NoteId, NoteId];

  type NoteId = ValueOf<typeof NoteId>;

  it('gives back what its handler made', async () => {
    const data = backendOf().dataFor({ name: 'ann' });
    const result = await data.run(copy, n1);

    expect(result.ok && (await data.get(note, result.value.copy))?.text).toBe('a');
    expect(await data.run(finish, n1)).toEqual({ ok: true, value: undefined });
  });

  it('is the entity\'s own, with its right beside `create`', async () => {
    const backend = backendOf();
    const admin = backend.dataFor({ name: 'admin' });
    const ann = backend.dataFor({ name: 'ann' });

    expect((await ann.find(note)).can).toEqual({ create: true, load: false });
    expect((await admin.find(note)).can).toEqual({ create: true, load: true });
    expect((await admin.get(note, n1))?.can).not.toHaveProperty('load');
    expect(await ann.run(load, { count: 2 })).toEqual(forbidden);
    expect(await admin.run(load, { count: 2 })).toEqual({ ok: true, value: { made: 2 } });
    expect((await admin.find(note)).total).toBe(5);
    expect(() => action(note, 'x', { on: 'entity', when: () => true } as never)).toThrow('no record says `when`');
  });

  it('is run with several records, all of them or none', async () => {
    const data = backendOf().dataFor({ name: 'ann' });

    expect(await data.run(finish, [n1, n3])).toEqual({ ok: false, error: { kind: 'notPossible', code: 'state' } });
    expect((await data.get(note, n1))?.done).toBe(false);
    expect(await data.run(finish, [n1, n2])).toEqual({ ok: true, value: [undefined, undefined] });
    expect((await data.get(note, n2))?.done).toBe(true);
  });

  it('tells a handler that gave no right result', async () => {
    const wrong = handle(copy, (() => ({})) as never);
    const data = backendOf([wrong, handlers[1], handlers[2]] as never).dataFor({ name: 'ann' });

    await expect(data.run(copy, n1)).rejects.toThrow('gave no right result: copy required');
  });
});

describe('an engine', () => {
  const AId = id('a');
  const a = entity(AId, { fields: { name: text({ required: true }), doc: file({ required: true }) } });
  const model = defineModel([a]);
  const domain = defineDomain({ model, timeZone: 'UTC' });

  it('forbids what nobody said', async () => {
    const data = inMemory(defineEngine({ domain, access: [] })).dataFor('me' as never);

    expect((await data.find(a)).total).toBe(0);
    expect((await data.find(a)).can.create).toBe(false);
    await expect(data.upload(new File([''], 'x'))).rejects.toThrow('userId');
  });

  it('is refused when something is missing or there twice', () => {
    const act = domainFor(model).action(a, 'act');
    const withAction = defineDomain({ model, timeZone: 'UTC', actions: [act] });
    const { allow, handle } = engineFor<typeof withAction, string>();
    const all = allow(a, { read: () => true });
    const run = handle(act, () => {});

    expect(() => defineEngine({ domain: withAction, access: [], handlers: [] as never })).toThrow(
      '"a.act" has no handler',
    );
    expect(() => defineEngine({ domain: withAction, access: [all], handlers: [run, run] })).toThrow(
      'There are two: handlers',
    );
    expect(() => defineEngine({ domain, access: [all, all] })).toThrow('There are two: rights for "a"');
    expect(() => domainFor(model).action(a, 'update')).toThrow('No action is named "update"');
  });
});

describe('files', () => {
  const upload = (user: typeof anna, backend = backendOf()) =>
    backend.dataFor(user).upload(new File(['hello'], 'plan.txt', { type: 'text/plain' }));

  it('are uploaded, saved with a record and loaded by who may read it', async () => {
    const backend = backendOf();
    const data = backend.dataFor(anna);
    const file = await upload(anna, backend);
    const created = await data.create(document, {
      meeting: m1,
      file: { ...file, name: 'Plan', size: 1, uploadedBy: 'x' },
    });

    if (!created.ok) {
      throw new Error(created.error.kind);
    }

    // Only its name is the user's.
    expect(created.value.file).toEqual({ ...file, name: 'Plan' });

    const url = await data.fileUrl(document, created.value.id, 'file');

    expect(await (await fetch(url ?? '')).text()).toBe('hello');
    expect(await backend.dataFor(admin).fileUrl(document, created.value.id, 'file')).toBe(url);
    expect(await backend.dataFor({ ...admin, isAdmin: false }).fileUrl(document, created.value.id, 'file'))
      .toBeUndefined();

    const { id: documentId } = created.value;

    expect(await data.update(document, documentId, { file: { ...created.value.file, name: '' } })).toMatchObject({
      error: { problems: [{ field: 'file.name', code: 'required' }] },
    });
    expect(await data.update(document, documentId, { file: { ...created.value.file, name: 'B' } })).toMatchObject({
      value: { file: { name: 'B', size: 5 } },
    });

    expect(await data.remove(document, [documentId])).toMatchObject({ ok: true });
    await expect(fetch(url ?? '')).rejects.toThrow();
  });

  it('are not another user\'s, nor another record\'s, nor discarded ones', async () => {
    const backend = backendOf();
    const data = backend.dataFor(anna);
    const refused = { error: { problems: [{ field: 'file', code: 'file' }] } };
    const of = await upload(admin, backend);

    expect(await data.create(document, { meeting: m1, file: of })).toMatchObject(refused);

    const own = await upload(anna, backend);

    expect(await data.create(document, { meeting: m1, file: own })).toMatchObject({ ok: true });
    expect(await data.create(document, { meeting: m1, file: own })).toMatchObject(refused);

    const gone = await upload(anna, backend);

    await data.discard([gone, own]);

    expect(await data.create(document, { meeting: m1, file: gone })).toMatchObject(refused);
    // An upload is one record's, also for the engine's own code within one change.
    const twice = await upload(anna, backend);
    const both = backend.transaction(async (tx) => {
      await tx.create(document, { meeting: m1, file: twice });
      await tx.create(document, { meeting: m1, file: twice });
    });

    await expect(both).rejects.toMatchObject({ error: { problems: [{ field: 'file', code: 'file' }] } });
    expect(await data.create(document, { meeting: m1, file: twice })).toMatchObject({ ok: true });

    // One that a record has stays.
    const { records } = await data.find(document);

    expect(await data.fileUrl(document, records[0]?.id as never, 'file')).toBeDefined();
  });
});

import { describe, expect, it } from 'vitest';

import type { ValueOf } from '../../main/index.js';
import {
  action,
  belongsTo,
  computed,
  defineDomain,
  defineModel,
  derived,
  entity,
  file,
  formulas,
  id,
  number,
  provided,
  search,
  sum,
  text,
  through,
} from '../../main/index.js';
import { defineServer, inMemory, provide, seed, serverFor } from '../../main/server/index.js';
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
import { admin, anna, backendOf, ben } from './board-manager-server.js';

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

  it('are kept by the server', async () => {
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
    const { allow } = serverFor<object>();
    const backend = inMemory(
      defineServer({
        domain: own,
        handlers: [],
        rules: [],
        access: [
          allow(own, list, { read: () => true, write: () => true }),
          allow(own, entry, { read: () => true, write: () => ({ 'list.state': { not: 'closed' } }) }),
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
  const raise = action(employee, 'raise', {
    params: { by: number({ required: true }) },
    when: ({ salary }) => salary !== undefined,
  });
  const domain = defineDomain({
    model,
    timeZone: 'UTC',
    formulas: [
      formulas(model, department, { cost: sum(employee, 'department', 'salary') }),
      formulas(model, employee, {
        yearly: derived(({ salary }) => (salary === undefined ? undefined : salary * 12)),
        bossYearly: through('boss.yearly'),
        mood: provided(),
      }),
    ],
    search: [search(model, employee, ['name', 'salary', 'boss.name'])],
    actions: [raise],
  });

  const { allow, handle, onCreate } = serverFor<User>();
  const isHr = ({ user }: { user: User }) => user.isHr;
  const access = [
    allow(domain, department, { read: () => true, fields: { cost: { read: isHr } } }),
    allow(domain, employee, {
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
  const server = defineServer({
    domain,
    access,
    handlers: [
      handle(
        domain,
        raise,
        ({ record, params, tx }) => tx.update(employee, record.id, { salary: record.salary + params.by }),
      ),
    ],
    // It sees everything.
    rules: [
      onCreate(
        domain,
        employee,
        ({ record, reject }) => (record.salary < 0 ? reject('salary', 'negative') : undefined),
      ),
    ],
    provided: [provide(domain, employee, {
      mood: async ({ record, tx }) => `${record.name}, one of ${(await tx.find(employee)).total}`,
    })],
  });
  const backend = () =>
    inMemory(server, {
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
    expect(names(await data.find(employee, { sort: { salary: 'desc' } }))).toEqual(['Anna', 'Carla']);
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

  it('are the server\'s own code\'s', async () => {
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

  it('are beside values the server provides', async () => {
    const data = backend().dataFor(own);

    expect(await data.get(employee, e1)).toMatchObject({ mood: 'Anna, one of 3' });
    await expect(data.find(employee, { sort: 'mood' })).rejects.toThrow('worked out by a function');
  });
});

describe('a server', () => {
  const AId = id('a');
  const a = entity(AId, { fields: { name: text({ required: true }), doc: file({ required: true }) } });
  const model = defineModel([a]);
  const domain = defineDomain({ model, timeZone: 'UTC' });

  it('forbids what nobody said', async () => {
    const data = inMemory(defineServer({ domain, access: [] })).dataFor('me' as never);

    expect((await data.find(a)).total).toBe(0);
    expect((await data.find(a)).can.create).toBe(false);
    await expect(data.upload(new File([''], 'x'))).rejects.toThrow('userId');
  });

  it('is refused when something is missing or there twice', () => {
    const act = action(a, 'act');
    const withAction = defineDomain({ model, timeZone: 'UTC', actions: [act] });
    const { allow, handle } = serverFor<string>();
    const all = allow(domain, a, { read: () => true });
    const run = handle(withAction, act, () => {});

    expect(() => defineServer({ domain: withAction, access: [], handlers: [] as never })).toThrow(
      '"a.act" has no handler',
    );
    expect(() => defineServer({ domain: withAction, access: [all], handlers: [run, run] })).toThrow(
      'There are two: handlers',
    );
    expect(() => defineServer({ domain, access: [all, all] })).toThrow('There are two: rights for "a"');
    expect(() => action(a, 'update')).toThrow('No action is named "update"');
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
    expect(await backend.dataFor({ ...ben, boards: [] }).fileUrl(document, created.value.id, 'file')).toBeUndefined();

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
    // One that a record has stays.
    const { records } = await data.find(document);

    expect(await data.fileUrl(document, records[0]?.id as never, 'file')).toBeDefined();
  });
});

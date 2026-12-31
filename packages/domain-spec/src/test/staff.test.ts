import { describe, expect, it } from 'vitest';

import type { Rule } from '../main/engine/index.js';
import { changesOf, defineEngine, engineFor, inMemory, seed } from '../main/engine/index.js';
import {
  belongsTo,
  defineDomain,
  defineModel,
  domainFor,
  entity,
  group,
  id,
  number,
  password,
  text,
  valueType,
} from '../main/index.js';
import { answer, domainToJson, remoteData } from '../main/wire/index.js';

// A small business with a restricted field, a filter that asks by it, and an empty group.

const OfficeId = id('office');
const EmployeeId = id('employee');
const Amount = valueType('amount', number());

const office = entity(OfficeId, { fields: { name: text({ required: true }), address: group({ city: text() }) } });

const employee = entity(EmployeeId, {
  fields: {
    name: text({ required: true }),
    salary: Amount({ required: true, restricted: true }),
    office: belongsTo(OfficeId),
    boss: belongsTo(EmployeeId),
  },
});

const model = defineModel([office, employee]);
const { filter } = domainFor(model);

const domain = defineDomain({
  model,
  timeZone: 'Europe/Berlin',
  filters: [filter(employee, 'earns', Amount, ({ given }) => ({ salary: given }))],
});

type User = { readonly id: string; readonly isManager: boolean };

const { allow, beforeSave } = engineFor<typeof domain, User>();

const access = [
  allow(office, { read: ({ user }) => user.isManager, write: () => true }),
  allow(employee, { read: () => true, write: () => true, fields: { salary: { read: ({ user }) => user.isManager } } }),
];

const seeds = [
  seed(office, [{ id: 'o1', name: 'Acme' }]),
  seed(employee, [{ id: 'e1', name: 'Ann', salary: Amount.of(100) }, {
    id: 'e2',
    name: 'Bob',
    salary: Amount.of(900),
  }]),
];

const clerk: User = { id: 'clerk', isManager: false };
const manager: User = { id: 'manager', isManager: true };

const backendOf = (rules: readonly Rule<User>[] = []) =>
  inMemory(defineEngine({ domain, access, rules }), { seed: seeds });

const namesOf = (page: { readonly records: readonly { readonly name: string }[] }) =>
  page.records.map(({ name }) => name);

describe('a restricted field', () => {
  it('is asked by a named filter only for who may see it', async () => {
    const earns = { where: { earns: Amount.of(900) } };

    expect(namesOf(await backendOf().dataFor(manager).find(employee, earns))).toEqual(['Bob']);
    expect(namesOf(await backendOf().dataFor(clerk).find(employee, earns))).toEqual([]);
  });
});

describe('a relation a rule sets', () => {
  it('may name a record the user may not', async () => {
    const backend = backendOf([beforeSave(employee, () => ({ office: OfficeId.of('o1') }))]);
    const data = backend.dataFor(clerk);

    expect(await data.update(employee, EmployeeId.of('e1'), { name: 'Anna' })).toMatchObject({
      ok: true,
      value: { name: 'Anna', office: 'o1' },
    });
  });

  it('is still refused where the user names such a record', async () => {
    const data = backendOf().dataFor(clerk);

    expect(await data.update(employee, EmployeeId.of('e1'), { office: OfficeId.of('o1') })).toEqual({
      ok: false,
      error: { kind: 'invalid', problems: [{ field: 'office', code: 'notFound' }] },
    });
  });
});

describe('the rights of another record', () => {
  it('lead back to no entity', () => {
    const rights = [allow(office, { read: () => true }), allow(employee, { as: 'boss' })];

    expect(() => defineEngine({ domain, access: rights })).toThrow('`as` leads back to "employee"');
  });
});

describe('a condition', () => {
  it('has a reference as all that is asked of a field', async () => {
    const least = defineDomain({
      model,
      timeZone: 'Europe/Berlin',
      filters: [filter(employee, 'earns', Amount, ({ given }) => ({ salary: { min: given } }) as never)],
    });
    const data = inMemory(defineEngine({ domain: least, access }), { seed: seeds }).dataFor(manager);

    await expect(data.find(employee, { where: { earns: Amount.of(900) } })).rejects.toThrow(
      'a reference is all that is asked of a field',
    );
  });
});

describe('an entity', () => {
  it('keeps no password', () => {
    expect(() => entity(id('account'), { fields: { login: group({ secret: password() }) } })).toThrow(
      '"login.secret" is a password',
    );
  });
});

describe('the wire', () => {
  const ends = (user: User) => {
    const direct = backendOf().dataFor(user);
    const ask = async (request: unknown) => JSON.parse(JSON.stringify(await answer(direct, request)));

    return { direct, ask, remote: remoteData(domain, ask) };
  };

  const invalid = (field: string, code: string) => ({
    ok: false,
    error: { kind: 'invalid', problems: [{ field, code }] },
  });

  it('gives an empty group as the engine does', async () => {
    const { direct, remote } = ends(manager);

    expect((await direct.get(office, OfficeId.of('o1')))?.address).toEqual({});
    expect((await remote.get(office, OfficeId.of('o1')))?.address).toEqual({});
  });

  it('answers what is no request of the domain as invalid', async () => {
    const { ask } = ends(manager);
    const find = (query: unknown) => ask({ call: 'find', entity: 'employee', query });
    const where = (asked: unknown) => find({ where: { kind: 'where', where: asked } });

    expect(await find({ sort: 5 })).toEqual(invalid('sort', 'type'));
    expect(await find({ sort: 'nothing' })).toEqual(invalid('sort', 'unknown'));
    expect(await find({ page: { offset: -1, limit: 10 } })).toEqual(invalid('page', 'type'));
    expect(await find({ include: { name: [] } })).toEqual(invalid('include.name', 'unknown'));
    expect(await find({ include: { office: ['nothing'] } })).toEqual(invalid('include.office', 'unknown'));
    expect(await find({ limit: 3 })).toEqual(invalid('query.limit', 'unknown'));
    expect(await where({ nothing: 1 })).toEqual(invalid('where.nothing', 'unknown'));
    expect(await where({ name: { like: 'A' } })).toEqual(invalid('where.name', 'type'));
    expect(await where({ name: { in: 'Ann' } })).toEqual(invalid('where.name', 'type'));
    expect(await where({ earns: 'much' })).toEqual(invalid('where.earns', 'type'));
    expect(await ask({ call: 'get', entity: 'employee' })).toEqual(invalid('id', 'type'));
    expect(await ask({ call: 'create', entity: 'employee' })).toEqual(invalid('values', 'type'));
    expect(await ask({ call: 'update', entity: 'employee', id: 'e1' })).toEqual(invalid('changes', 'type'));
    expect(await ask({ call: 'remove', entity: 'employee' })).toEqual(invalid('ids', 'type'));
    expect(await ask({ call: 'move', entity: 'employee', id: 'e1', to: { before: 'e2' } })).toEqual(
      invalid('call', 'unknown'),
    );
    expect(await ask({ call: 'run', entity: 'employee', action: 'constructor' })).toEqual(invalid('action', 'unknown'));
    expect(await ask({ call: 'choices', entity: 'employee', field: 'name', query: {} })).toEqual(
      invalid('field', 'unknown'),
    );
    expect(await ask({ call: 'choices', entity: 'employee', field: 'boss', query: { values: {}, show: ['x'] } }))
      .toEqual(invalid('query.show', 'unknown'));
  });

  it('still answers a request that is one', async () => {
    const { ask } = ends(manager);
    const found = await ask({
      call: 'find',
      entity: 'employee',
      query: {
        where: { kind: 'where', where: { salary: { min: 500 }, 'office.name': { empty: true } } },
        sort: [{ by: 'name', direction: 'desc' }],
        page: { offset: 0, limit: 5 },
        include: { office: ['name'] },
      },
    });

    expect(found.value.records.map((each: { name: string }) => each.name)).toEqual(['Bob']);
  });
});

describe('the changes from an installed domain', () => {
  it('refuse a field within a group that is kept in another form', () => {
    const changed = entity(OfficeId, {
      fields: { name: text({ required: true }), address: group({ city: number() }) },
    });

    expect(changesOf(domainToJson(domain), defineModel([changed, employee]))).toEqual({
      changes: [],
      refused: ['"office.address.city" was a text and is a number now: its values cannot be kept.'],
    });
  });
});

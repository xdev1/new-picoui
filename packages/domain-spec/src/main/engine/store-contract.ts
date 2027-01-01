import type {
  DomainData,
  Store,
  StoreAnswer,
  StoredRow,
  StoreOperand,
  StoreOperator,
  StoreQuery,
  StoreReader,
  StoresByTenant,
  StoreTest,
  StoreTransaction,
  StoreType,
  StoreValue,
} from '../api/index.js';
import { defineDomain } from '../dsl/domain.js';
import { defineModel, entity } from '../dsl/entity.js';
import {
  boolean,
  choice,
  date,
  dateTime,
  file,
  group,
  list,
  number,
  oneOf,
  refersTo,
  text,
  time,
} from '../dsl/fields.js';
import { id as idOf } from '../dsl/value-types.js';
import { isObject } from '../reading/read.js';
import { answerQuery } from './reference.js';
import { StoreConflict } from './store-conflict.js';
import { UPLOAD, uploadStates } from './system.js';
import { always, compare, constant, id, never } from './tests.js';

export { storeContract };

const ThingId = idOf('thing');
const PartId = idOf('part');

const sizes = ['small', 'medium', 'large'] as const;
const states = { open: {}, closed: { reason: text() } } as const;

const thing = entity(ThingId, {
  fields: {
    name: text(),
    count: number(),
    day: date(),
    at: time(),
    start: dateTime(),
    zoned: dateTime({ zone: true }),
    size: choice(sizes),
    done: boolean(),
    status: oneOf(states),
    tags: choice(['red', 'green', 'blue'], { multiple: true }),
    address: group({ city: text(), floor: number() }),
    attached: file(),
  },
});

const part = entity(PartId, {
  fields: {
    name: text(),
    thing: refersTo(ThingId),
    price: number(),
    open: boolean(),
    lines: list({ thing: refersTo(ThingId), amount: number() }),
  },
});

const domain = defineDomain({ model: defineModel([thing, part]) });

const row = (key: string, position: number, values: StoredRow['values']): StoredRow => ({
  id: key,
  version: `v-${key}`,
  position,
  values,
});

const things = [
  row('a', 0, {
    name: 'Pear',
    count: 3,
    day: '2027-03-01',
    at: '09:00:00',
    start: '2027-03-01T10:00:00.5',
    zoned: '2027-01-01T10:00:00+01:00[Europe/Berlin]',
    size: 'large',
    done: true,
    status: { is: 'closed', reason: 'Sold' },
    tags: ['red'],
    address: { city: 'Bonn', floor: 2 },
    attached: { id: 'f1', uploadedAt: '2027-01-01T10:00:00.5Z' },
  }),
  row('B', 1, {
    name: 'äpfel 10',
    count: 10,
    day: '2027-01-15',
    at: '09:00:00.5',
    start: '2027-03-01T10:00:00',
    zoned: '2027-01-01T09:00:00+00:00[UTC]',
    size: 'small',
    status: { is: 'open' },
    tags: ['green', 'blue'],
    attached: { id: 'f2', uploadedAt: '2027-01-01T10:00:00Z' },
  }),
  row('c', 0, { name: 'Apfel 9', size: 'medium', done: false, address: { floor: -1 } }),
  row('d', 2, { count: 3, day: '2026-12-31', size: 'small', tags: [], name: '' }),
  row('e', 1, { name: 'PEAR', count: -1, day: '2027-01-15', done: true }),
];

const parts = [
  row('p1', 1, {
    name: 'Bolt',
    thing: 'a',
    price: 3,
    lines: [{ thing: 'c', amount: 1 }, {}, { thing: 'B' }, { thing: 'x' }],
  }),
  row('p2', 0, { name: 'Nut', thing: 'a', price: 5, open: true, lines: [] }),
  row('p3', 2, { name: 'bolt', thing: 'B', price: 3, lines: [{ thing: 'a' }, { thing: 'c', amount: 4 }] }),
  row('p4', 0, { name: 'Pin', thing: 'x', open: true }),
];

// Another tenant's rows, with the ids of the first one's: an answer that has one of them differs.
const otherThings = [
  ...things.map((each) => row(each.id, 9, { name: 'Foreign pear', count: 10, done: true, tags: ['red', 'blue'] })),
  row('x', 0, { name: 'Foreign apple', count: 3, day: '2027-01-15', size: 'small' }),
];

const otherParts = [
  ...parts.map((each) => row(each.id, 9, { name: 'Foreign', thing: 'e', price: 100, open: true })),
  row('p9', 0, { name: 'Foreign bolt', thing: 'a', price: 3, open: true, lines: [{ thing: 'd' }] }),
];

const field = (path: string, type: StoreType, many = false): StoreValue => ({
  kind: 'field',
  path: path.split('.'),
  type,
  many,
});

const outer = (up: number, value: StoreValue): StoreOperand => ({ kind: 'outer', up, value });
const and = (...tests: readonly StoreTest[]): StoreTest => ({ kind: 'and', tests });
const or = (...tests: readonly StoreTest[]): StoreTest => ({ kind: 'or', tests });
const not = (test: StoreTest): StoreTest => ({ kind: 'not', test });
const equals = (value: StoreValue, ...values: readonly unknown[]) => compare(value, 'equals', constant(values));

const name = field('name', 'text');
const count = field('count', 'number');
const price = field('price', 'number');
const tags = field('tags', { rank: ['red', 'green', 'blue'] }, true);
const ofThing = field('thing', 'key');
const isPart = compare(ofThing, 'equals', outer(1, id));

const partsOf = (
  take: Extract<StoreValue, { kind: 'others' }>['take'],
  more: Partial<Extract<StoreValue, { kind: 'others' }>> = {},
): StoreValue => ({ kind: 'others', entity: 'part', where: isPart, take, ...more });

const related = (by: StoreValue, value: StoreValue, where?: StoreTest): StoreValue => ({
  kind: 'related',
  by,
  entity: 'thing',
  value,
  ...(where === undefined ? {} : { where }),
});

// Values of each type, each with one to compare it with.
const compared: readonly (readonly [StoreValue, unknown])[] = [
  [id, 'a'],
  [name, 'Pear'],
  [name, 'ÄPFEL 10'],
  [count, 3],
  [field('done', 'boolean'), true],
  [field('done', 'boolean'), false],
  [field('day', 'date'), '2027-01-15'],
  [field('at', 'time'), '09:00'],
  [field('start', 'dateTime'), '2027-03-01T10:00'],
  [field('zoned', 'zonedDateTime'), '2027-01-01T09:00:00+00:00[UTC]'],
  [field('attached.uploadedAt', 'instant'), '2027-01-01T10:00:00.000Z'],
  [field('size', { rank: sizes }), 'medium'],
  [field('status.is', { rank: Object.keys(states) }), 'closed'],
  [field('address.city', 'text'), 'bonn'],
  [tags, 'green'],
  [partsOf('count'), 1],
  [partsOf('sum', { of: price }), 3],
];

const operators: readonly StoreOperator[] = ['equals', 'contains', 'atLeast', 'atMost', 'under'];

const thingTests: readonly StoreTest[] = [
  always,
  never,
  ...compared.flatMap(([value, other]) => [
    ...operators.map((operator) => compare(value, operator, constant([other]))),
    { kind: 'empty', value } as const,
  ]),
  compare(name, 'contains', constant(['apf'])),
  equals(id),
  equals(id, 'a', 'e', 'x'),
  equals(tags, 'red', 'blue'),
  { kind: 'empty', value: field('address', 'json') },
  not(equals(count, 3)),
  or(equals(count, 10), equals(field('done', 'boolean'), true)),
  and(equals(count, 3), not(equals(name, 'pear'))),
  // Without a value, not even itself.
  compare(count, 'equals', outer(0, count)),
  { kind: 'exists', entity: 'part', where: isPart },
  { kind: 'exists', entity: 'part', where: and(isPart, equals(field('open', 'boolean'), true)) },
  { kind: 'exists', entity: 'part', where: compare(field('lines.thing', 'key', true), 'equals', outer(1, id)) },
  // Things with a part of the price that a part of another thing has.
  {
    kind: 'exists',
    entity: 'part',
    where: and(isPart, {
      kind: 'exists',
      entity: 'part',
      where: and(compare(price, 'equals', outer(1, price)), not(compare(ofThing, 'equals', outer(2, id)))),
    }),
  },
];

const byPrice = [{ value: price, direction: 'desc' }] as const;

const thingValues: Readonly<Record<string, StoreValue | StoreTest>> = {
  id,
  name,
  city: field('address.city', 'text'),
  address: field('address', 'json'),
  tags,
  count: partsOf('count'),
  sum: partsOf('sum', { of: price }),
  min: partsOf('min', { of: price }),
  max: partsOf('max', { of: price }),
  first: partsOf('first', { of: name }),
  dearest: partsOf('first', { of: name, sort: byPrice }),
  collected: partsOf('collect', { of: name, sort: byPrice }),
  prices: partsOf('collect', { of: price }),
  open: partsOf('collect', { of: name, where: and(isPart, equals(field('open', 'boolean'), true)) }),
  guarded: { kind: 'guarded', where: equals(field('done', 'boolean'), true), value: name },
  isThree: equals(count, 3),
};

const others = field('lines.thing', 'key', true);

const partValues: Readonly<Record<string, StoreValue | StoreTest>> = {
  thing: related(ofThing, name),
  sum: related(ofThing, partsOf('sum', { of: price })),
  done: related(ofThing, name, equals(field('done', 'boolean'), true)),
  others: related(others, name),
  tags: related(others, tags),
  larger: related(others, id, compare(count, 'atLeast', outer(1, price))),
  amounts: field('lines.amount', 'number', true),
  lines: field('lines', 'json'),
};

const sortedBy = (...values: readonly StoreValue[]): readonly StoreQuery[] =>
  (['asc', 'desc'] as const).map((direction) => ({
    entity: 'thing',
    sort: values.map((value) => ({ value, direction })),
  }));

const queries: readonly StoreQuery[] = [
  { entity: 'thing' },
  { entity: 'part' },
  ...thingTests.map((where) => ({ entity: 'thing', where, total: true })),
  ...compared.flatMap(([value]) => sortedBy(value)),
  ...sortedBy(count, name),
  { entity: 'part', sort: [{ value: related(ofThing, name), direction: 'asc' }] },
  { entity: 'part', where: compare(related(others, name), 'contains', constant(['apfel'])) },
  { entity: 'thing', select: thingValues },
  { entity: 'part', select: partValues },
  {
    entity: 'thing',
    where: compare(count, 'atLeast', constant([0])),
    sort: [{ value: count, direction: 'desc' }],
    page: { offset: 1, limit: 1 },
    select: { name },
    total: true,
  },
  { entity: 'thing', page: { offset: 4, limit: 10 }, total: true },
  { entity: 'thing', page: { offset: 9, limit: 10 }, total: true },
];

const pause = async () => {
  for (let index = 0; index < 5; index += 1) {
    await new Promise((resolve) => setTimeout(resolve));
  }
};

// As the engine does: again, where another transaction came between.
async function changed(store: Store, run: (tx: StoreTransaction) => Promise<void>, tries = 5): Promise<void> {
  try {
    await store.transaction(run);
  } catch (error) {
    if (tries <= 1 || !(error instanceof StoreConflict)) {
      throw error;
    }

    await changed(store, run, tries - 1);
  }
}

const idsOf = ({ rows }: StoreAnswer) => rows.map((each) => each.row.id).join(' ');

// The names of an object in one order: a store may give another one.
const textOf = (value: unknown): string =>
  JSON.stringify(
    value,
    (_, each: unknown) =>
      isObject(each) ? Object.fromEntries(Object.entries(each).toSorted(([a], [b]) => (a < b ? -1 : 1))) : each,
  ) ?? '';

function expectSame(found: unknown, expected: unknown, what: string): void {
  const [given, wanted] = [textOf(found), textOf(expected)];

  if (given !== wanted) {
    throw new Error(`The store is not right: ${what}. It gave ${given}, not ${wanted}.`);
  }
}

/**
 * Checks a store against what the engine asks of one: the answers to its queries (as
 * `answerQuery()` gives them) and its transactions. Throws what it finds wrong first; for the tests
 * of a store.
 *
 * ```ts
 * await storeContract(async (domain) => {
 *   await upgradePostgres(pool, domain);
 *
 *   return (tenant) => postgresStore(pool, domain.model, { tenant });
 * });
 * ```
 *
 * `make` gives the stores of an empty place for a domain, one for each tenant it is asked for. Their
 * texts are compared in the locale `en`.
 */
async function storeContract(make: (domain: DomainData) => StoresByTenant | Promise<StoresByTenant>): Promise<void> {
  const storeOf = await make(domain);
  const [store, other] = [storeOf('one'), storeOf('two')];
  const all = { things: { entity: 'thing' }, parts: { entity: 'part' } } as const;
  const rowsOf = ({ rows }: StoreAnswer) => rows.map((each) => each.row);
  const thingsOf = async (reader: StoreReader) => idsOf(await reader.rows({ entity: 'thing' }));

  await store.transaction(async (tx) => {
    await tx.put('thing', things);
    await tx.put('part', parts);

    expectSame(await thingsOf(tx), 'a c B e d', 'a transaction reads what it put');
  });

  await other.transaction(async (tx) => {
    expectSame(rowsOf(await tx.rows(all.things)), [], 'a tenant has nothing of another one');

    await tx.put('thing', otherThings);
    await tx.put('part', otherParts);
  });

  await store.read(async (reader) => {
    for (const query of queries) {
      const expected = answerQuery((name) => (name === 'thing' ? things : parts), query);

      expectSame(await reader.rows(query), expected, `the answer to ${JSON.stringify(query)}`);
    }
  });

  const failure = new Error('given up');
  const thrown = await store
    .transaction(async (tx) => {
      await tx.put('thing', [row('f', 0, { name: 'Lost' })]);
      await tx.delete('thing', ['a']);

      throw failure;
    })
    .catch((error: unknown) => error);

  expectSame(thrown === failure, true, 'a transaction throws what its function threw');

  await store.transaction(async (tx) => {
    expectSame(await thingsOf(tx), 'a c B e d', 'nothing is kept of a transaction that threw');

    await tx.put('thing', []);
    await tx.delete('thing', []);

    expectSame(await thingsOf(tx), 'a c B e d', 'a write of no rows changes nothing');

    // One that is there and new ones, together; one of the deleted is not there.
    await tx.put('thing', [
      { ...row('B', 5, { name: 'Banana' }), version: 'v-B2' },
      row('y', 6, { name: 'Yes' }),
      row('z', 7, { name: 'Zero' }),
    ]);
    await tx.delete('thing', ['c', 'x', 'y', 'z']);
    await tx.put('part', [row('p5', 0, { name: 'New', thing: 'B' })]);

    const { rows } = await tx.rows({
      entity: 'thing',
      where: equals(id, 'B', 'c'),
      select: { parts: partsOf('count') },
    });

    expectSame(
      rows,
      [{ row: { ...row('B', 5, { name: 'Banana' }), version: 'v-B2' }, selected: { parts: 2 } }],
      'a transaction reads what it changed',
    );
  });

  await store.read(async (reader) => {
    expectSame(await thingsOf(reader), 'a e d B', 'a transaction is kept');

    // Longer than the change beside it.
    await store.transaction((tx) => tx.delete('thing', ['e']));

    expectSame(await thingsOf(reader), 'a e d B', 'the reads are of one moment');
  });

  expectSame(await store.read(thingsOf), 'a d B', 'the next reads are of a later one');

  const upload = row('f1', 0, { name: 'plan.txt', uploadedAt: '2027-01-10T08:00:00Z', state: 'staged' });
  const state: StoreValue = { kind: 'field', path: ['state'], type: { rank: uploadStates }, many: false };

  await store.transaction((tx) => tx.put(UPLOAD, [upload]));
  expectSame(
    (await store.read((reader) => reader.rows({ entity: UPLOAD, where: equals(state, 'staged') }))).rows,
    [{ row: upload, selected: {} }],
    'it keeps the rows of the engine too (`storedModelOf`)',
  );

  await other.read(async (reader) => {
    for (const [query, rows] of [[all.things, otherThings], [all.parts, otherParts]] as const) {
      const expected = rowsOf(answerQuery(() => rows, query));

      expectSame(rowsOf(await reader.rows(query)), expected, 'a tenant keeps its rows, whatever another one writes');
    }

    expectSame(rowsOf(await reader.rows({ entity: UPLOAD })), [], 'a tenant has no file of another one');
  });

  await other.transaction((tx) => tx.delete('thing', ['a', 'B']));
  expectSame(await store.read(thingsOf), 'a d B', 'a tenant deletes none of another one\'s rows');

  const named = { entity: 'thing', where: equals(name, 'Only'), total: true } as const;

  await Promise.all(['g', 'h'].map((key) =>
    changed(store, async (tx) => {
      const { total } = await tx.rows(named);

      await pause();

      if (total === 0) {
        await tx.put('thing', [row(key, 9, { name: 'Only' })]);
      }
    })
  ));

  expectSame((await store.read((reader) => reader.rows(named))).total, 1, 'two transactions at once make one row');

  const ofA = { entity: 'thing', where: equals(id, 'a') } as const;
  const countOf = async (reader: StoreReader) => Number((await reader.rows(ofA)).rows[0]?.row.values['count']);

  await Promise.all([1, 2].map(() =>
    changed(store, async (tx) => {
      const now = await countOf(tx);

      await pause();
      await tx.put('thing', [row('a', 0, { count: now + 1 })]);
    })
  ));

  expectSame(await store.read(countOf), 5, 'of two transactions at once, none is lost');
}

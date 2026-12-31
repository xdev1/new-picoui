import type { Model, Store, StoredCondition, StoredQuery, StoredRow } from '../api/index.js';
import { defineModel, entity } from '../dsl/entity.js';
import { belongsTo, boolean, choice, date, number, text } from '../dsl/fields.js';
import { id } from '../dsl/value-types.js';
import { matches, sorted } from './stored.js';

export { storeContract };

const ThingId = id('thing');

const thing = entity(ThingId, {
  fields: {
    name: text(),
    size: number(),
    day: date(),
    kind: choice(['small', 'medium', 'large']),
    done: boolean(),
    parent: belongsTo(ThingId),
    tags: choice(['red', 'green', 'blue'], { multiple: true }),
  },
});

const model = defineModel([thing]);

const row = (key: string, position: number, values: StoredRow['values']): StoredRow => ({
  id: key,
  version: `v-${key}`,
  position,
  values,
});

const first = [
  row('a', 0, { name: 'Pear', size: 3, day: '2027-03-01', kind: 'large', done: true, tags: ['red'] }),
  row('b', 1, { name: 'apple', size: 10, day: '2027-01-15', kind: 'small', parent: 'a', tags: ['green', 'blue'] }),
  row('c', 0, { name: 'Fig', kind: 'medium', parent: 'a', done: false }),
  row('d', 2, { size: 3, day: '2026-12-31', kind: 'small', parent: 'b', tags: [] }),
  row('e', 1, { name: 'Apple pie', size: -1, day: '2027-01-15', done: true }),
];

const where = (asked: Record<string, unknown>): StoredCondition => ({ kind: 'where', where: asked });

const conditions: readonly StoredCondition[] = [
  where({}),
  where({ id: 'c' }),
  where({ name: 'Fig' }),
  where({ parent: 'a' }),
  where({ parent: 'a', kind: 'small' }),
  where({ size: 3 }),
  where({ done: true }),
  where({ tags: 'blue' }),
  where({ kind: { in: ['small', 'large'] } }),
  where({ id: { in: ['a', 'e', 'x'] } }),
  where({ kind: { not: 'small' } }),
  where({ name: { empty: true } }),
  where({ tags: { empty: false } }),
  where({ name: { contains: 'APPLE' } }),
  where({ size: { min: 3 } }),
  where({ size: { min: 0, max: 3 } }),
  where({ day: { max: '2027-01-15' } }),
  where({ day: { min: '2027-01-15', max: '2027-01-15' } }),
  { kind: 'not', condition: where({ parent: 'a' }) },
  { kind: 'or', conditions: [where({ size: 10 }), where({ done: true })] },
  { kind: 'and', conditions: [where({ parent: 'a' }), { kind: 'not', condition: where({ kind: 'small' }) }] },
  { kind: 'or', conditions: [] },
  { kind: 'and', conditions: [] },
];

const sorts: readonly NonNullable<StoredQuery['sort']>[] = [
  [],
  [['name', 'asc']],
  [['name', 'desc']],
  [['size', 'asc']],
  [['size', 'desc'], ['name', 'asc']],
  [['day', 'desc']],
  [['kind', 'asc']],
  [['done', 'desc']],
  [['id', 'desc']],
];

const idsOf = (rows: readonly StoredRow[]) => rows.map((each) => each.id).join(' ');

function expectSame(found: unknown, expected: unknown, what: string): void {
  const [given, wanted] = [JSON.stringify(found), JSON.stringify(expected)];

  if (given !== wanted) {
    throw new Error(`The store is not right: ${what}. It gave ${given}, not ${wanted}.`);
  }
}

/**
 * Checks a store against what the engine asks of one: the rows it keeps, its queries (as `matches()`
 * and `sorted()` answer them) and its transactions. Throws what it finds wrong first; for the tests
 * of a store.
 *
 * ```ts
 * await storeContract((model) => postgresStore(pool, model));
 * ```
 *
 * `make` gives an empty store for a model, another one with each call.
 */
async function storeContract(make: (model: Model) => Store | Promise<Store>): Promise<void> {
  const store = await make(model);

  await store.transaction(async (tx) => {
    for (const each of first) {
      await tx.put('thing', each);
    }

    expectSame(idsOf(await tx.rows('thing')), 'a b c d e', 'a transaction reads what it put');
  });

  await store.read(async (reader) => {
    expectSame(await reader.get('thing', 'b'), first[1], 'a row is read as it was put');
    expectSame(await reader.get('thing', 'x'), undefined, 'no row of an unknown id');
    expectSame(idsOf(await reader.rows('thing')), 'a b c d e', 'rows without a query, as they were first put');
    expectSame(await reader.count('thing'), 5, 'the count of all rows');

    for (const condition of conditions) {
      const asked = JSON.stringify(condition);
      const fitting = first.filter((each) => matches(thing, each, condition));

      expectSame(idsOf(await reader.rows('thing', { where: condition })), idsOf(fitting), `the rows of ${asked}`);
      expectSame(await reader.count('thing', { where: condition }), fitting.length, `the count of ${asked}`);
    }

    for (const sort of sorts) {
      expectSame(
        idsOf(await reader.rows('thing', { sort })),
        idsOf(sorted(thing, first, sort)),
        `the order of ${JSON.stringify(sort)}`,
      );
    }

    const query = {
      where: where({ size: { min: 0 } }),
      sort: [['size', 'desc']],
      page: { offset: 1, limit: 2 },
    } as const;

    expectSame(idsOf(await reader.rows('thing', query)), 'a d', 'a page of sorted rows');
    expectSame(await reader.count('thing', query), 3, 'a count, whatever the page');
    expectSame(idsOf(await reader.rows('thing', { page: { offset: 4, limit: 10 } })), 'e', 'the last page');
  });

  const failure = new Error('given up');
  const thrown = await store
    .transaction(async (tx) => {
      await tx.put('thing', row('f', 0, { name: 'Lost' }));
      await tx.delete('thing', 'a');

      throw failure;
    })
    .catch((error: unknown) => error);

  expectSame(thrown === failure, true, 'a transaction throws what its function threw');

  await store.transaction(async (tx) => {
    expectSame(idsOf(await tx.rows('thing')), 'a b c d e', 'nothing is kept of a transaction that threw');

    await tx.put('thing', { ...row('b', 5, { name: 'Banana' }), version: 'v-b2' });
    await tx.delete('thing', 'c');
    await tx.delete('thing', 'x');
    await tx.put('thing', row('g', 0, { name: 'New', parent: 'b' }));

    expectSame((await tx.get('thing', 'b'))?.version, 'v-b2', 'a transaction reads a row it changed');
    expectSame(await tx.get('thing', 'c'), undefined, 'a transaction does not read a row it deleted');
    expectSame(idsOf(await tx.rows('thing', { where: where({ parent: 'b' }) })), 'd g', 'a query in a transaction');
  });

  await store.read(async (reader) => {
    expectSame(idsOf(await reader.rows('thing')), 'a b d e g', 'a changed row keeps its place, a new one is last');
    expectSame(await reader.count('thing', { where: where({ name: 'Banana' }) }), 1, 'a changed row is found as it is');
    expectSame(idsOf(await reader.rows('thing', { where: where({ parent: 'a' }) })), '', 'no row of a changed value');
  });
}

import { describe, expect, it } from 'vitest';

import type {
  StoredRow,
  StoreOperator,
  StoreQuery,
  StoreSortKey,
  StoreTest,
  StoreType,
  StoreValue,
} from '../../main/engine/index.js';
import { answerQuery, fitsTest, foldText, isMany, textRules, typeOf } from '../../main/engine/index.js';

const row = (id: string, position: number, values: StoredRow['values']): StoredRow => ({
  id,
  version: `v-${id}`,
  position,
  values,
});

const tables: Readonly<Record<string, readonly StoredRow[]>> = {
  team: [
    row('t2', 0, { name: 'Änna', city: null, lead: 'p1' }),
    row('t1', 0, { name: 'zebra', address: { city: 'Bonn' }, tags: ['b', '', 'a'], lead: 'p9' }),
    row('t3', 1, { name: 'anna', done: false, parts: [{ size: 1 }, {}, { size: 3 }], tags: [] }),
  ],
  person: [
    row('p1', 2, { name: 'Ben', team: 't1', size: 3, state: { is: 'on' }, friends: ['p3', 'p9', 'p2'] }),
    row('p2', 1, { name: 'Cleo', team: 't1', size: 5, state: { is: 'off' }, open: true }),
    row('p3', 1, { name: 'ben', team: 't2', friends: ['p1'] }),
    row('p4', 0, { name: 'Dora', team: 't1', size: 3 }),
  ],
};

const id: StoreValue = { kind: 'id' };

const field = (path: string, type: StoreType = 'text', many = false): StoreValue => ({
  kind: 'field',
  path: path.split('.'),
  type,
  many,
});

const constant = (...values: unknown[]) => ({ kind: 'constant', values }) as const;
const outer = (up: number, value: StoreValue) => ({ kind: 'outer', up, value }) as const;

const is = (
  value: StoreValue,
  given: ReturnType<typeof constant> | ReturnType<typeof outer>,
  operator: StoreOperator = 'equals',
): StoreTest => ({ kind: 'compare', value, operator, with: given });

const every: StoreTest = { kind: 'and', tests: [] };
const none: StoreTest = { kind: 'or', tests: [] };
const ofTeam = is(field('team', 'key'), outer(1, id));

const answer = (query: StoreQuery) => answerQuery((entity) => tables[entity] ?? [], query);
const idsOf = (query: StoreQuery) => answer(query).rows.map((each) => each.row.id).join(' ');
const teams = (where: StoreTest) => idsOf({ entity: 'team', where });
const people = (where: StoreTest) => idsOf({ entity: 'person', where });

/** What is selected of one row. */
const of = (entity: string, which: string, value: StoreValue | StoreTest) =>
  answer({ entity, where: is(id, constant(which)), select: { it: value } }).rows[0]?.selected['it'];

const people3 = (take: 'count' | 'sum' | 'min' | 'max' | 'first' | 'collect', given: {
  readonly of?: StoreValue;
  readonly sort?: readonly StoreSortKey[];
  readonly where?: StoreTest;
} = {}): StoreValue => ({ kind: 'others', entity: 'person', where: ofTeam, take, ...given });

describe('a value', () => {
  it('is the row\'s id', () => {
    expect(of('team', 't1', id)).toBe('t1');
  });

  it('is what is at a path, without what is none', () => {
    expect(of('team', 't1', field('address.city'))).toBe('Bonn');
    expect(of('team', 't2', field('address.city'))).toBeUndefined();
    expect(of('team', 't2', field('city'))).toBeUndefined();
    expect(of('team', 't1', field('tags', 'text', true))).toEqual(['b', 'a']);
    expect(of('team', 't3', field('tags', 'text', true))).toEqual([]);
    expect(of('team', 't3', field('done', 'boolean'))).toBe(false);
    expect(of('person', 'p1', field('state.is', { rank: ['on', 'off'] }))).toBe('on');
  });

  it('is that of each part, where the path leads into a list', () => {
    expect(of('team', 't3', field('parts.size', 'number', true))).toEqual([1, 3]);
    expect(of('team', 't3', field('parts', 'json'))).toEqual([{ size: 1 }, {}, { size: 3 }]);
  });

  it('is that of the related rows, in the order of their ids', () => {
    const lead = (value: StoreValue): StoreValue => ({
      kind: 'related',
      by: field('lead', 'key'),
      entity: 'person',
      value,
    });
    const friends = (where?: StoreTest): StoreValue => ({
      kind: 'related',
      by: field('friends', 'key', true),
      entity: 'person',
      value: field('name'),
      ...(where === undefined ? {} : { where }),
    });

    expect(of('team', 't2', lead(field('name')))).toBe('Ben');
    // There is no such row, and no id.
    expect(of('team', 't1', lead(field('name')))).toBeUndefined();
    expect(of('team', 't3', lead(field('name')))).toBeUndefined();
    expect(of('person', 'p1', friends())).toEqual(['ben', 'Cleo']);
    expect(of('person', 'p1', friends(is(field('team', 'key'), outer(1, field('team', 'key')))))).toEqual(['Cleo']);
    // A path of two steps.
    expect(of('team', 't2', lead(friends()))).toEqual(['ben', 'Cleo']);
  });

  it('is made of other rows', () => {
    const size = field('size', 'number');
    const byName = [{ value: field('name'), direction: 'desc' }] as const;

    expect(of('team', 't1', people3('count'))).toBe(3);
    expect(of('team', 't3', people3('count'))).toBe(0);
    expect(of('team', 't1', people3('sum', { of: size }))).toBe(11);
    expect(of('team', 't3', people3('sum', { of: size }))).toBe(0);
    expect(of('team', 't1', people3('min', { of: size }))).toBe(3);
    expect(of('team', 't1', people3('max', { of: size }))).toBe(5);
    expect(of('team', 't2', people3('max', { of: size }))).toBeUndefined();
    // By the position without a sort.
    expect(of('team', 't1', people3('first', { of: field('name') }))).toBe('Dora');
    expect(of('team', 't1', people3('first', { of: field('name'), sort: byName }))).toBe('Dora');
    expect(of('team', 't1', people3('collect', { of: field('name'), sort: byName }))).toEqual(['Dora', 'Cleo', 'Ben']);
    expect(of('team', 't1', people3('collect', { of: size }))).toEqual([3, 5]);
    expect(of('team', 't3', people3('collect', { of: size }))).toEqual([]);
    expect(of('team', 't3', people3('first', { of: size }))).toBeUndefined();
  });

  it('is guarded by a test', () => {
    const guarded: StoreValue = {
      kind: 'guarded',
      where: is(field('open', 'boolean'), constant(true)),
      value: field('name'),
    };

    expect(of('person', 'p2', guarded)).toBe('Cleo');
    expect(of('person', 'p1', guarded)).toBeUndefined();
  });

  it('has a type and may be several', () => {
    const name: StoreValue = { kind: 'related', by: field('friends', 'key', true), entity: 'person', value: id };

    expect([id, field('a', 'date'), name].map(typeOf)).toEqual(['key', 'date', 'key']);
    expect([id, field('a'), field('a', 'text', true), name].map(isMany)).toEqual([false, false, true, true]);
    expect(typeOf({ kind: 'guarded', where: every, value: field('a', 'time') })).toBe('time');
    expect(isMany({ kind: 'guarded', where: every, value: name })).toBe(true);

    for (const take of ['count', 'sum', 'min', 'max', 'first', 'collect'] as const) {
      const value = people3(take, { of: field('a', 'date', true) });

      expect(typeOf(value)).toBe(take === 'count' || take === 'sum' ? 'number' : 'date');
      expect(isMany(value)).toBe(take === 'collect');
    }
  });
});

describe('a test', () => {
  it('holds when one value and one of the operand\'s are so', () => {
    const tags = field('tags', 'text', true);

    expect(teams(is(tags, constant('x', 'B')))).toBe('t1');
    expect(teams(is(tags, constant()))).toBe('');
    expect(people(is(field('size', 'number'), constant(4), 'atLeast'))).toBe('p2');
    expect(people(is(field('size', 'number'), constant(3), 'atMost'))).toBe('p4 p1');
    expect(people(is(field('size', 'number'), constant(3), 'under'))).toBe('');
    expect(people(is(field('size', 'number'), constant(5), 'under'))).toBe('p4 p1');
    expect(people(is(field('name'), constant('BE'), 'contains'))).toBe('p3 p1');
  });

  it('asks whether a value is none', () => {
    expect(teams({ kind: 'empty', value: field('tags', 'text', true) })).toBe('t2 t3');
    expect(teams({ kind: 'empty', value: field('address', 'json') })).toBe('t2 t3');
    expect(teams({ kind: 'empty', value: field('done', 'boolean') })).toBe('t1 t2');
  });

  it('is combined', () => {
    const three = is(field('size', 'number'), constant(3));

    expect(people(every)).toBe('p4 p2 p3 p1');
    expect(people(none)).toBe('');
    expect(people({ kind: 'and', tests: [three, is(field('name'), constant('ben'))] })).toBe('p1');
    expect(people({ kind: 'or', tests: [three, is(field('open', 'boolean'), constant(true))] })).toBe('p4 p2 p1');
    // Also where there is no value.
    expect(people({ kind: 'not', test: three })).toBe('p2 p3');
  });

  it('asks for other rows, and for the rows around', () => {
    const exists = (entity: string, where: StoreTest): StoreTest => ({ kind: 'exists', entity, where });

    expect(teams(exists('person', ofTeam))).toBe('t1 t2');
    // 0: the row itself.
    expect(people(is(field('name'), outer(0, field('name'))))).toBe('p4 p2 p3 p1');
    // 2: a person whose team has somebody of their size, but not themselves.
    expect(
      people(exists(
        'team',
        {
          kind: 'and',
          tests: [
            is(id, outer(1, field('team', 'key'))),
            exists('person', {
              kind: 'and',
              tests: [
                ofTeam,
                is(field('size', 'number'), outer(2, field('size', 'number'))),
                { kind: 'not', test: is(id, outer(2, id)) },
              ],
            }),
          ],
        },
      )),
    ).toBe('p4 p1');
  });
});

describe('an answer', () => {
  const byName = { value: field('name'), direction: 'asc' } as const;
  const bySize = { value: field('size', 'number'), direction: 'desc' } as const;

  it('has its rows in their order', () => {
    expect(idsOf({ entity: 'team', sort: [byName] })).toBe('t2 t3 t1');
    expect(idsOf({ entity: 'team', sort: [{ ...byName, direction: 'desc' }] })).toBe('t1 t2 t3');
    // None is last in both directions.
    expect(idsOf({ entity: 'person', sort: [bySize] })).toBe('p2 p4 p1 p3');
    expect(idsOf({ entity: 'person', sort: [{ ...bySize, direction: 'asc' }, byName] })).toBe('p1 p4 p2 p3');
    // By the first of several, then by the position and the id.
    expect(idsOf({ entity: 'team', sort: [{ value: field('tags', 'text', true), direction: 'asc' }] })).toBe(
      't1 t2 t3',
    );
    expect(idsOf({ entity: 'nothing' })).toBe('');
  });

  it('has a page of them, their number and what is selected', () => {
    const where = is(field('team', 'key'), constant('t1'));

    expect(answer({ entity: 'person', where, sort: [bySize], page: { offset: 1, limit: 1 }, total: true })).toEqual({
      rows: [{ row: tables['person']?.[3], selected: {} }],
      total: 3,
    });
    expect(answer({ entity: 'person', page: { offset: 4, limit: 9 } })).toEqual({ rows: [] });
    expect(of('person', 'p1', is(field('size', 'number'), constant(3)))).toBe(true);
    expect(of('person', 'p2', is(field('size', 'number'), constant(3)))).toBe(false);
  });
});

describe('how the types compare', () => {
  const fits = (type: StoreType, value: unknown, operator: StoreOperator, other: unknown) =>
    fitsTest(type, [value], operator, [other]);

  /** Before, the same or after. */
  const order = (type: StoreType, a: unknown, b: unknown) =>
    [fits(type, a, 'under', b), fits(type, a, 'atMost', b), fits(type, a, 'atLeast', b)]
      .map((each) => (each ? 'x' : '-')).join('');
  const [before, same, after] = ['xx-', '-xx', '--x'];

  it('a text by its fold and the locale', () => {
    for (const each of ['muller', 'MÜLLER', 'Mu\u0308ller', 'Müller']) {
      expect(fits('text', 'Müller', 'equals', each)).toBe(true);
      expect(order('text', 'Müller', each)).toBe(same);
    }

    expect(fits('text', 'caf\u00e9', 'equals', 'cafe\u0301')).toBe(true);
    expect(fits('text', 'Müller', 'equals', 'Mueller')).toBe(false);
    expect(fits('text', 'Herr Müller', 'contains', 'MULL')).toBe(true);
    expect(fits('text', 'Herr Müller', 'contains', 'x')).toBe(false);
    expect(order('text', 'a2', 'a10')).toBe(before);
    expect(order('text', 'ä', 'z')).toBe(before);
    expect(textRules('sv').compare('ä', 'z')).toBeGreaterThan(0);
    expect(fitsTest('text', ['ä'], 'atLeast', ['z'], textRules('sv'))).toBe(true);
    expect(foldText('ÀÉÎ ﬁ')).toBe('aei fi');
  });

  it('a key by its code units', () => {
    expect(fits('key', 'a', 'equals', 'A')).toBe(false);
    expect(fits('key', 'a', 'equals', 'a')).toBe(true);
    expect(order('key', 'B', 'a')).toBe(before);
    expect(order('key', 'a2', 'a10')).toBe(after);
    expect(fits('key', 'abc', 'contains', 'b')).toBe(false);
  });

  it('a number and a boolean', () => {
    expect(fits('number', 3, 'equals', 3)).toBe(true);
    expect(order('number', 9, 10)).toBe(before);
    expect(fits('number', 13, 'contains', 3)).toBe(false);
    expect(fits('boolean', false, 'equals', false)).toBe(true);
    expect(fits('boolean', false, 'equals', true)).toBe(false);
    expect(order('boolean', false, true)).toBe(before);
    expect(fits('boolean', true, 'contains', true)).toBe(false);
  });

  it('a day and a time by when they are', () => {
    expect(order('date', '2026-12-31', '2027-01-01')).toBe(before);
    expect(fits('date', '2027-01-01', 'equals', '2027-01-01')).toBe(true);
    expect(fits('date', '2027-01-01', 'contains', '2027')).toBe(false);
    expect(order('time', '09:00:00', '09:00:00.5')).toBe(before);
    expect(fits('time', '09:00', 'equals', '09:00:00')).toBe(true);
    expect(order('dateTime', '2027-01-01T10:00:00.5', '2027-01-01T10:00:00')).toBe(after);
    expect(fits('dateTime', '2027-01-01T10:00', 'equals', '2027-01-01T10:00:00')).toBe(true);
  });

  it('a moment by its instant', () => {
    expect(order('instant', '2027-01-01T10:00:00.5Z', '2027-01-01T10:00:00Z')).toBe(after);
    expect(fits('instant', '2027-01-01T10:00:00.000Z', 'equals', '2027-01-01T10:00:00Z')).toBe(true);

    const berlin = '2027-01-01T10:00:00+01:00[Europe/Berlin]';

    expect(fits('zonedDateTime', berlin, 'equals', '2027-01-01T09:00:00+00:00[UTC]')).toBe(true);
    expect(order('zonedDateTime', berlin, '2027-01-01T09:30:00+00:00[UTC]')).toBe(before);
    expect(fits('zonedDateTime', berlin, 'contains', berlin)).toBe(false);
  });

  it('a choice by its place', () => {
    const rank = { rank: ['small', 'medium', 'large'] };

    expect(fits(rank, 'small', 'equals', 'Small')).toBe(false);
    expect(fits(rank, 'small', 'equals', 'small')).toBe(true);
    expect(order(rank, 'medium', 'large')).toBe(before);
    expect(fits(rank, 'small', 'contains', 'small')).toBe(false);
  });

  it('nothing else', () => {
    for (const operator of ['equals', 'contains', 'atLeast', 'atMost', 'under'] as const) {
      expect(fits('json', { a: 1 }, operator, { a: 1 })).toBe(false);
      expect(fitsTest('number', [], operator, [1])).toBe(false);
      expect(fitsTest('number', [1], operator, [])).toBe(false);
    }
  });
});

import { describe, expect, it } from 'vitest';

import type { ConditionScope } from '../main/index.js';
import {
  and,
  belongsTo,
  boolean,
  choice,
  computed,
  count,
  date,
  dateTime,
  defineDomain,
  defineModel,
  derived,
  domainFor,
  entity,
  exists,
  file,
  group,
  id,
  list,
  longText,
  not,
  number,
  oneOf,
  or,
  provided,
  text,
  through,
  time,
  today,
} from '../main/index.js';
import type { QueryErrorCode } from '../main/reading/index.js';
import { checkCondition, checkQuery, conditionOperators, QueryError } from '../main/reading/index.js';

const TeamId = id('team');
const TaskId = id('task');

const team = entity(TeamId, {
  fields: {
    name: text({ required: true }),
    address: group({ city: text(), since: date() }),
    tasks: computed(number({ required: true })),
    label: computed(text()),
  },
  sort: 'name',
});

const task = entity(TaskId, {
  fields: {
    title: text({ required: true }),
    notes: longText(),
    size: number(),
    done: boolean(),
    due: date(),
    at: time(),
    start: dateTime(),
    zoned: dateTime({ zone: true }),
    level: choice(['low', 'high']),
    tags: choice(['a', 'b', 'c'], { multiple: true }),
    status: oneOf({ open: {}, closed: { reason: text() } }),
    team: belongsTo(TeamId),
    steps: list({ name: text() }),
    paper: file(),
    teamName: computed(text()),
    teamLabel: computed(text()),
    mood: computed(text()),
  },
});

const model = defineModel([team, task]);
const { formulas, filter, search } = domainFor(model);

const domain = defineDomain({
  model,
  formulas: [
    formulas(team, { tasks: count(task, 'team'), label: derived(({ name }) => name) }),
    formulas(task, { teamName: through('team.name'), teamLabel: through('team.label' as never), mood: provided() }),
  ],
  filters: [filter(task, 'ofTeam', TeamId, ({ given }) => ({ team: given }))],
  search: [search(task, ['title', 'team.name'])],
});

const scope: ConditionScope = { refs: ['own', 'given', 'from', 'today'], from: 'team', exists: true, filters: true };
const queries: ConditionScope = { refs: ['today'], exists: false, filters: true };

const check = (written: unknown, within = scope) => checkCondition(domain, 'task', written, within);

const compare = (path: string, operator: string, operand: unknown) => ({
  kind: 'compare',
  path,
  operator,
  with: Array.isArray(operand) ? { kind: 'values', values: operand } : operand,
});

const day = Temporal.PlainDate.from('2027-01-10');

function refusal(run: () => unknown): readonly [QueryErrorCode, string] | undefined {
  try {
    run();
  } catch (error) {
    if (error instanceof QueryError) {
      return [error.code, error.at];
    }

    throw error;
  }

  return undefined;
}

describe('a checked condition', () => {
  it('has one form for each written one', () => {
    expect(check({ title: 'x', size: 1 })).toEqual({
      kind: 'and',
      conditions: [compare('title', 'equals', ['x']), compare('size', 'equals', [1])],
    });
    expect(check({ title: 'x' })).toEqual(compare('title', 'equals', ['x']));
    expect(check({})).toEqual({ kind: 'and', conditions: [] });
    expect(check({ level: { in: ['low', 'high'] } })).toEqual(compare('level', 'equals', ['low', 'high']));
    expect(check({ level: { not: 'low' } })).toEqual({ kind: 'not', condition: compare('level', 'equals', ['low']) });
    expect(check({ steps: { empty: true } })).toEqual({ kind: 'empty', path: 'steps' });
    expect(check({ size: { empty: false } })).toEqual({ kind: 'not', condition: { kind: 'empty', path: 'size' } });
    expect(check({ notes: { contains: 'x' } })).toEqual(compare('notes', 'contains', ['x']));
    expect(check({ size: { min: 1, max: 5 } })).toEqual({
      kind: 'and',
      conditions: [compare('size', 'atLeast', [1]), compare('size', 'atMost', [5])],
    });
    expect(check({ due: { max: day } })).toEqual(compare('due', 'atMost', [day]));
    expect(check({ ofTeam: 't1' })).toEqual({ kind: 'filter', name: 'ofTeam', given: 't1' });
    expect(check(or({ title: 'x' }, not({ size: 1 }), and()))).toEqual({
      kind: 'or',
      conditions: [
        compare('title', 'equals', ['x']),
        { kind: 'not', condition: compare('size', 'equals', [1]) },
        { kind: 'and', conditions: [] },
      ],
    });
  });

  it('has the references by what they are', () => {
    expect(check({ team: { ref: 'own', path: 'team' } })).toEqual(
      compare('team', 'equals', { kind: 'ref', ref: 'own', path: 'team' }),
    );
    expect(check({ title: { ref: 'from', path: 'address.city' } })).toEqual(
      compare('title', 'equals', { kind: 'ref', ref: 'from', path: 'address.city' }),
    );
    expect(check({ team: { ref: 'given' } })).toEqual(compare('team', 'equals', { kind: 'given' }));
    expect(check({ start: { min: today } })).toEqual(compare('start', 'atLeast', { kind: 'today' }));
    expect(check({ due: today })).toEqual(compare('due', 'equals', { kind: 'today' }));
    // Within an `exists()`, `own` is still the record that is asked for.
    expect(check(exists(team, { name: { ref: 'own', path: 'title' } }))).toEqual({
      kind: 'exists',
      entity: 'team',
      where: compare('name', 'equals', { kind: 'ref', ref: 'own', path: 'title' }),
    });
  });

  it('takes the values of every kind of field', () => {
    for (
      const written of [
        { id: 't1' },
        { done: false },
        { at: Temporal.PlainTime.from('10:00') },
        { start: Temporal.PlainDateTime.from('2027-01-10T10:00') },
        { zoned: Temporal.ZonedDateTime.from('2027-01-10T10:00[UTC]') },
        { 'paper.uploadedAt': Temporal.Instant.from('2027-01-10T10:00Z') },
        { tags: 'a' },
        { status: 'closed' },
        { 'status.reason': 'x' },
        { 'team.address.since': day },
        { teamName: 'x' },
        { 'team.tasks': { min: 1 } },
      ]
    ) {
      expect(refusal(() => check(written))).toBeUndefined();
    }
  });

  it('refuses a path nothing is asked at', () => {
    for (const path of ['titel', 'team.nam', 'steps.name', 'mood', 'team.label', 'teamLabel', 'constructor']) {
      expect([path, refusal(() => check({ [path]: 'x' }))]).toEqual([path, ['path', `where.${path}`]]);
    }

    const account = entity(id('account'), { fields: { name: text() } });
    const secret = { ...account, fields: { ...account.fields, word: { ...account.fields.name, kind: 'password' } } };

    expect(
      refusal(() =>
        checkCondition(
          { model: { kind: 'model', entities: { account: secret as never } }, formulas: {}, filters: {} },
          'account',
          { word: 'x' },
          queries,
        )
      ),
    ).toEqual(['path', 'where.word']);
  });

  it('refuses an operator that is none, or none of the field', () => {
    const wrong: readonly Readonly<Record<string, unknown>>[] = [
      { title: { like: 'x' } },
      { title: {} },
      { title: { not: 'x', in: ['y'] } },
      { size: { min: 1, max: 2, not: 3 } },
      { size: { contains: '1' } },
      { id: { contains: '1' } },
      { team: { contains: 't' } },
      { title: { min: 'a' } },
      { done: { max: true } },
      { tags: { contains: 'a' } },
      { tags: { min: 'a' } },
      { 'team.address': 'x' },
      // A state is asked by its name.
      { status: { is: 'open' } },
      { paper: { not: 'x' } },
      { steps: { in: [] } },
    ];

    for (const written of wrong) {
      expect([written, refusal(() => check(written))?.[0]]).toEqual([written, 'operator']);
    }

    expect(conditionOperators).toEqual(['empty', 'in', 'not', 'contains', 'min', 'max']);
  });

  it('refuses a value of another kind', () => {
    const wrong: readonly Readonly<Record<string, unknown>>[] = [
      { title: 5 },
      { title: null },
      { title: undefined },
      { size: '5' },
      { size: Number.NaN },
      { done: 'yes' },
      { due: '2027-01-10' },
      { start: day },
      { zoned: Temporal.PlainDateTime.from('2027-01-10T10:00') },
      { at: '10:00' },
      { level: 'middle' },
      { tags: ['a'] },
      { status: 'gone' },
      { team: 5 },
      { title: { contains: 5 } },
      { title: { in: 'x' } },
      { title: { in: [1] } },
      { title: { empty: 'yes' } },
      { ofTeam: 5 },
    ];

    for (const written of wrong) {
      expect([written, refusal(() => check(written))?.[0]]).toEqual([written, 'value']);
    }

    expect(refusal(() => check('x'))).toEqual(['value', 'where']);
  });

  it('refuses a reference that is not there, or that no limit has', () => {
    const wrong = [
      { team: { ref: 'other' } },
      { title: { ref: 'own', path: 'titel' } },
      { title: { ref: 'own', path: 'mood' } },
      { title: { ref: 'from', path: 'title' } },
      { title: { ref: 'own', path: 'steps' } },
      { size: { min: { ref: 'own', path: 'size' } } },
      { size: { not: { ref: 'given' } } },
      { due: { in: { ref: 'today' } } },
      { size: { min: today } },
      { at: { min: today } },
      { title: today },
    ];

    for (const written of wrong) {
      expect([written, refusal(() => check(written))?.[0]]).toEqual([written, 'reference']);
    }
  });

  it('has only what its scope has', () => {
    expect(refusal(() => check(exists(team, {}), queries))).toEqual(['exists', 'where']);
    expect(refusal(() => check(exists(entity(id('other'), { fields: {} }), {})))).toEqual(['exists', 'where']);
    expect(refusal(() => check({ team: { ref: 'own', path: 'team' } }, queries))).toEqual(['reference', 'where.team']);
    expect(refusal(() => check({ ofTeam: 't1' }, { ...queries, filters: false }))).toEqual(['path', 'where.ofTeam']);
    expect(refusal(() => check({ due: today }, { ...queries, refs: [] }))).toEqual(['reference', 'where.due']);
  });
});

describe('the conditions of a domain', () => {
  const of = (options: Partial<Parameters<typeof defineDomain>[0]>) => () =>
    defineDomain({
      model,
      formulas: [
        formulas(team, { tasks: count(task, 'team'), label: provided() }),
        formulas(task, { teamName: provided(), teamLabel: provided(), mood: provided() }),
      ],
      ...options,
    } as never);
  const { choicesOf } = domainFor(model);
  const ref = (name: string, path?: string) => ({ ref: name, ...(path === undefined ? {} : { path }) }) as never;

  it('are checked where they are defined, each by its scope', () => {
    const inFormula = (where: object) =>
      of({
        formulas: [
          formulas(team, { tasks: count(task, 'team', { where }), label: provided() }),
          formulas(task, { teamName: provided(), teamLabel: provided(), mood: provided() }),
        ],
      } as never);
    const inFilter = (where: object) => of({ filters: [filter(task, 'by', TeamId, () => where)] });
    const inChoice = (where: object) => of({ choices: [choicesOf(task, { team: () => where })] });

    expect(inFormula({ due: { min: today } })).not.toThrow();
    expect(inFormula({ title: ref('own', 'title') })).toThrow('The formula of "team.tasks": ');
    expect(inFilter({ team: ref('given'), title: ref('own', 'notes'), due: today })).not.toThrow();
    expect(inFilter({ team: ref('from', 'team') })).toThrow('The filter "by": ');
    expect(inFilter({ mood: 'good' })).toThrow('"task.mood" is worked out by a function');
    expect(inChoice({ name: ref('from', 'title'), id: ref('own', 'id') })).not.toThrow();
    expect(inChoice({ name: ref('given') })).toThrow('The choices of "task.team": ');
    expect(inChoice({ title: 'x' })).toThrow('has no field "title"');
  });

  it('ask by no filter', () => {
    expect(
      of({ filters: [filter(task, 'a', TeamId, () => ({})), filter(task, 'b', TeamId, () => ({ a: 't' }) as never)] }),
    )
      .toThrow('has no field "a"');
  });
});

describe('a checked query', () => {
  const ask = (query: object, name = 'task') => checkQuery(domain, name, query as never);

  it('has all that was left out', () => {
    expect(ask({})).toEqual({
      entity: 'task',
      where: { kind: 'and', conditions: [] },
      search: [],
      sort: [],
      include: {},
    });
    expect(ask({}, 'team').sort).toEqual([{ path: 'name', direction: 'asc' }]);
    expect(
      ask({
        where: { title: 'x' },
        search: '  big   Plan ',
        sort: ['title', { by: 'team.name', direction: 'desc' }],
        page: { offset: 20, limit: 10 },
        include: { team: ['name'] },
      }),
    ).toEqual({
      entity: 'task',
      where: compare('title', 'equals', ['x']),
      search: ['big', 'Plan'],
      sort: [{ path: 'title', direction: 'asc' }, { path: 'team.name', direction: 'desc' }],
      page: { offset: 20, limit: 10 },
      include: { team: ['name'] },
    });
  });

  it('refuses a search, a sort, a page and an include that cannot be answered', () => {
    expect(refusal(() => ask({ search: 'x' }, 'team'))).toEqual(['search', 'search']);
    expect(refusal(() => ask({ search: ' ' }, 'team'))).toBeUndefined();
    expect(refusal(() => ask({ sort: 'titel' }))).toEqual(['path', 'sort']);
    expect(refusal(() => ask({ sort: 'mood' }))).toEqual(['path', 'sort']);
    expect(refusal(() => ask({ sort: 'steps' }))).toEqual(['sort', 'sort']);
    expect(refusal(() => ask({ sort: [{ by: 'title', direction: 'up' }] }))).toEqual(['sort', 'sort']);

    for (const page of [{ offset: -1, limit: 1 }, { offset: 0, limit: 0 }, { offset: 0.5, limit: 1 }]) {
      expect(refusal(() => ask({ page }))).toEqual(['page', 'page']);
    }

    expect(refusal(() => ask({ include: { title: [] } }))).toEqual(['include', 'include.title']);
    expect(refusal(() => ask({ include: { team: ['nothing'] } }))).toEqual(['include', 'include.team']);
  });
});

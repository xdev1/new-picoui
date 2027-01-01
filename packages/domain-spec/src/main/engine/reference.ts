import type {
  StoreAnswer,
  StoredRow,
  StoreOperator,
  StoreQuery,
  StoreSortKey,
  StoreTest,
  StoreType,
  StoreValue,
} from '../api/index.js';
import { isBlank } from '../reading/compare.js';
import { isObject } from '../reading/read.js';
import type { TextRules } from './texts.js';
import { textRules } from './texts.js';

export type { RowSource };
export { answerQuery, fitsTest, isMany, isValue, typeOf };

/** All rows of an entity, in any order. The same list as long as none of them changed. */
type RowSource = (entity: string) => readonly StoredRow[];

/** The row that is asked for, then those around it. */
type Frames = readonly StoredRow[];

type Compare = (a: unknown, b: unknown) => number;

type TimeKind = { readonly from: (text: string) => unknown; readonly compare: Compare };

const timeKind = <T>(type: { from(text: string): T; compare(a: T, b: T): number }): TimeKind => ({
  from: (text) => type.from(text),
  compare: (a, b) => type.compare(a as T, b as T),
});

const timeKinds = {
  date: timeKind(Temporal.PlainDate),
  time: timeKind(Temporal.PlainTime),
  dateTime: timeKind(Temporal.PlainDateTime),
  instant: timeKind(Temporal.Instant),
  // By the instant, whatever the zone.
  zonedDateTime: {
    from: (text) => Temporal.ZonedDateTime.from(text).toInstant(),
    compare: timeKind(Temporal.Instant).compare,
  },
} as const satisfies Record<string, TimeKind>;

const byCodeUnits = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

// By the list of an entity's rows: they are looked at once per path, however many ask for one.
const indexes = new WeakMap<readonly StoredRow[], Map<string, ReadonlyMap<unknown, readonly StoredRow[]>>>();

/** The type of a value, so how it compares. */
function typeOf(value: StoreValue): StoreType {
  switch (value.kind) {
    case 'id':
      return 'key';

    case 'field':
      return value.type;

    case 'related':
    case 'guarded':
      return typeOf(value.value);

    case 'others':
      return value.take === 'count' || value.take === 'sum' || value.of === undefined ? 'number' : typeOf(value.of);
  }
}

/** Whether a value may be several. */
function isMany(value: StoreValue): boolean {
  switch (value.kind) {
    case 'id':
      return false;

    case 'field':
      return value.many;

    case 'related':
      return isMany(value.by) || isMany(value.value);

    case 'others':
      return value.take === 'collect';

    case 'guarded':
      return isMany(value.value);
  }
}

/** Compares values in their stored form, each read once. */
class Values {
  readonly rules: TextRules;
  readonly #times = new Map<TimeKind, Map<string, unknown>>();
  readonly #folds = new Map<string, string>();

  constructor(rules: TextRules) {
    this.rules = rules;
  }

  equals(type: StoreType, a: unknown, b: unknown): boolean {
    return type === 'text'
      ? this.#fold(a) === this.#fold(b)
      : type === 'key' || typeof type === 'object'
      ? a === b
      : type !== 'json' && this.compare(type, a, b) === 0;
  }

  compare(type: StoreType, a: unknown, b: unknown): number {
    if (typeof type === 'object') {
      return type.rank.indexOf(String(a)) - type.rank.indexOf(String(b));
    }

    switch (type) {
      case 'text':
        return this.rules.compare(String(a), String(b));

      case 'key':
        return byCodeUnits(String(a), String(b));

      case 'number':
      case 'boolean':
        return Number(a) - Number(b);

      case 'json':
        return 0;

      default: {
        const kind: TimeKind = timeKinds[type];

        return kind.compare(this.#time(kind, a), this.#time(kind, b));
      }
    }
  }

  fits(type: StoreType, value: unknown, operator: StoreOperator, other: unknown): boolean {
    switch (operator) {
      case 'equals':
        return this.equals(type, value, other);

      case 'contains':
        return type === 'text' && this.#fold(value).includes(this.#fold(other));

      case 'atLeast':
        return type !== 'json' && this.compare(type, value, other) >= 0;

      case 'atMost':
        return type !== 'json' && this.compare(type, value, other) <= 0;

      case 'under':
        return type !== 'json' && this.compare(type, value, other) < 0;
    }
  }

  #fold(value: unknown): string {
    return this.#folds.getOrInsertComputed(String(value), this.rules.fold);
  }

  #time(kind: TimeKind, value: unknown): unknown {
    return this.#times.getOrInsertComputed(kind, () => new Map()).getOrInsertComputed(String(value), kind.from);
  }
}

/** Whether two lists of values of a type are so to each other: the table of the types. */
function fitsTest(
  type: StoreType,
  values: readonly unknown[],
  operator: StoreOperator,
  others: readonly unknown[],
  rules: TextRules = textRules(),
): boolean {
  return fitsAny(new Values(rules), type, values, operator, others);
}

const fitsAny = (
  by: Values,
  type: StoreType,
  values: readonly unknown[],
  operator: StoreOperator,
  others: readonly unknown[],
) => values.some((value) => others.some((other) => by.fits(type, value, operator, other)));

/** The answer to a query over rows: every store's. One without queries of its own calls it. */
function answerQuery(source: RowSource, query: StoreQuery, rules: TextRules = textRules()): StoreAnswer {
  return new Answer(source, rules).to(query);
}

class Answer {
  readonly #source: RowSource;
  readonly #values: Values;

  constructor(source: RowSource, rules: TextRules) {
    this.#source = source;
    this.#values = new Values(rules);
  }

  to({ entity, where, sort = [], page, select = {}, total }: StoreQuery): StoreAnswer {
    const found = this.#sorted(this.#rowsOf(entity, where, []), sort, []);
    const shown = page === undefined ? found : found.slice(page.offset, page.offset + page.limit);

    return {
      rows: shown.map((row) => ({
        row,
        selected: Object.fromEntries(
          Object.entries(select).map(([name, each]) => [name, this.#selected(each, [row])]),
        ),
      })),
      ...(total ? { total: found.length } : {}),
    };
  }

  #selected(asked: StoreValue | StoreTest, frames: Frames): unknown {
    if (!isValue(asked)) {
      return this.#holds(asked, frames);
    }

    const all = this.#read(asked, frames);

    return isMany(asked) ? all : all[0];
  }

  // The values of the innermost row.
  #read(value: StoreValue, frames: Frames): readonly unknown[] {
    const [row] = frames;

    switch (value.kind) {
      case 'id':
        return row === undefined ? [] : [row.id];

      case 'field':
        return valuesAt(row?.values, value.path, value.type);

      case 'related':
        return this.#read(value.by, frames).flatMap((id) => {
          const other = this.#byKey(value.entity, []).get(id)?.[0];
          const inner = other === undefined ? [] : [other, ...frames];

          return other === undefined || (value.where !== undefined && !this.#holds(value.where, inner))
            ? []
            : this.#read(value.value, inner);
        });

      case 'others':
        return this.#ofOthers(value, frames);

      case 'guarded':
        return this.#holds(value.where, frames) ? this.#read(value.value, frames) : [];
    }
  }

  #ofOthers({ entity, where, take, of, sort = [] }: Extract<StoreValue, { kind: 'others' }>, frames: Frames) {
    const rows = this.#rowsOf(entity, where, frames);

    if (take === 'count' || of === undefined) {
      return [rows.length];
    }

    const type = typeOf(of);
    const isOrdered = take === 'first' || take === 'collect';
    const values = (isOrdered ? this.#sorted(rows, sort, frames) : rows)
      .flatMap((row) => this.#read(of, [row, ...frames]));

    switch (take) {
      case 'sum':
        return [values.reduce<number>((sum, each) => sum + Number(each), 0)];

      case 'first':
        return values.slice(0, 1);

      case 'collect':
        return values.filter((each, index) =>
          values.findIndex((other) => other === each || this.#values.equals(type, other, each)) === index
        );

      default: {
        const sign = take === 'min' ? 1 : -1;

        return values.toSorted((a, b) => this.#values.compare(type, a, b) * sign).slice(0, 1);
      }
    }
  }

  #holds(test: StoreTest, frames: Frames): boolean {
    switch (test.kind) {
      case 'compare': {
        const { value, operator, with: operand } = test;
        const others = operand.kind === 'constant'
          ? operand.values
          : this.#read(operand.value, frames.slice(operand.up));

        return fitsAny(this.#values, typeOf(value), this.#read(value, frames), operator, others);
      }

      case 'empty':
        return this.#read(test.value, frames).length === 0;

      case 'exists':
        return this.#candidates(test.entity, test.where, frames)
          .some((row) => this.#holds(test.where, [row, ...frames]));

      case 'not':
        return !this.#holds(test.test, frames);

      case 'and':
        return test.tests.every((each) => this.#holds(each, frames));

      case 'or':
        return test.tests.some((each) => this.#holds(each, frames));
    }
  }

  #rowsOf(entity: string, where: StoreTest | undefined, frames: Frames): readonly StoredRow[] {
    return where === undefined
      ? this.#source(entity)
      : this.#candidates(entity, where, frames).filter((row) => this.#holds(where, [row, ...frames]));
  }

  // The rows a test may hold for: by a key that all of them have, not each row there is.
  #candidates(entity: string, where: StoreTest, frames: Frames): readonly StoredRow[] {
    for (const each of where.kind === 'and' ? where.tests : [where]) {
      if (each.kind === 'compare' && each.operator === 'equals' && typeOf(each.value) === 'key') {
        const { value, with: operand } = each;
        const path = value.kind === 'id' ? [] : value.kind === 'field' ? value.path : undefined;
        const keys = operand.kind === 'constant'
          ? operand.values
          : operand.up > 0
          ? this.#read(operand.value, frames.slice(operand.up - 1))
          : undefined;

        if (path !== undefined && keys !== undefined) {
          const rows = this.#byKey(entity, path);

          return [...new Set(keys.flatMap((key) => rows.get(key) ?? []))];
        }
      }
    }

    return this.#source(entity);
  }

  // The rows by each of the values at a path; without a path, by their ids.
  #byKey(entity: string, path: readonly string[]): ReadonlyMap<unknown, readonly StoredRow[]> {
    const rows = this.#source(entity);

    return indexes.getOrInsertComputed(rows, () => new Map()).getOrInsertComputed(JSON.stringify(path), () => {
      const byKey = new Map<unknown, StoredRow[]>();

      for (const row of rows) {
        for (const key of new Set(path.length === 0 ? [row.id] : valuesAt(row.values, path, 'key'))) {
          byKey.getOrInsertComputed(key, () => []).push(row);
        }
      }

      return byKey;
    });
  }

  #sorted(rows: readonly StoredRow[], sort: readonly StoreSortKey[], around: Frames): readonly StoredRow[] {
    const keys = sort.map(({ value, direction }) => ({ type: typeOf(value), sign: direction === 'desc' ? -1 : 1 }));

    return rows
      .map((row) => ({ row, firsts: sort.map(({ value }) => this.#read(value, [row, ...around])[0]) }))
      .toSorted((a, b) => {
        for (const [index, { type, sign }] of keys.entries()) {
          const [x, y] = [a.firsts[index], b.firsts[index]];
          // None is last in both directions.
          const compared = x === undefined || y === undefined
            ? Number(x === undefined) - Number(y === undefined)
            : this.#values.compare(type, x, y) * sign;

          if (compared !== 0) {
            return compared;
          }
        }

        return a.row.position - b.row.position || byCodeUnits(a.row.id, b.row.id);
      })
      .map(({ row }) => row);
  }
}

const isValue = (asked: StoreValue | StoreTest): asked is StoreValue =>
  asked.kind === 'id' || asked.kind === 'field' || asked.kind === 'related' || asked.kind === 'others'
  || asked.kind === 'guarded';

// What is at a path, without the values that are none; of a list of parts, all of theirs.
function valuesAt(from: unknown, [name, ...rest]: readonly string[], type: StoreType): readonly unknown[] {
  if (Array.isArray(from) && !(name === undefined && type === 'json')) {
    return from.flatMap((each) => valuesAt(each, name === undefined ? [] : [name, ...rest], type));
  }

  if (name === undefined) {
    return isBlank(from) ? [] : [from];
  }

  return isObject(from) && Object.hasOwn(from, name) ? valuesAt(from[name], rest, type) : [];
}

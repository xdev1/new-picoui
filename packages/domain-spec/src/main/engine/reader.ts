import type { AnyEntity, Condition, Engine, Fields, Sort, StoredCondition } from '../api/index.js';
import { conditionOf } from '../dsl/conditions.js';
import { isBlank } from '../reading/compare.js';
import { targetOf } from '../reading/fields.js';
import { fieldAt, orderOf } from '../reading/paths.js';
import { readFields } from '../reading/read.js';
import { DataError } from './data-error.js';
import { everyOf, filterBy, mapAll, someOf } from './each.js';
import { Evaluator, HIDDEN } from './evaluate.js';
import type { UserRights } from './rights.js';
import type { Row, RowValues } from './rows.js';
import type { StoredPart } from './stored.js';
import { storedOrder, storedPart } from './stored.js';

export type { AnyChoicesQuery, AnyInclude, AnyQuery };
export { Reader };

type AnyInclude = Readonly<Record<string, readonly string[] | undefined>>;

type PageOptions = { readonly offset: number; readonly limit: number };

/** A query as it is read at run time. */
type AnyQuery = {
  /** As it was written: conditions by field, or a combination of them. */
  readonly where?: unknown;
  readonly search?: string;
  readonly sort?: Sort;
  readonly page?: PageOptions;
  readonly include?: AnyInclude;
};

type AnyChoicesQuery = {
  readonly id?: string;
  readonly values: RowValues;
  readonly show: readonly string[];
  readonly search?: string;
  readonly page?: PageOptions;
};

/** Reads the stored records, for the engine's own code or as one user sees them (`rights`). */
class Reader {
  readonly evaluator: Evaluator;
  readonly #engine: Engine;
  readonly #rights: UserRights | undefined;
  // For a provider: its records are without provided values, else they would ask each other without end.
  readonly #isForProvider: boolean;

  constructor(engine: Engine, evaluator: Evaluator, rights?: UserRights, isForProvider = false) {
    this.#engine = engine;
    this.evaluator = evaluator;
    this.#rights = rights;
    this.#isForProvider = isForProvider;
  }

  async find(entity: string, query: AnyQuery = {}): Promise<{ records: readonly RowValues[]; total: number }> {
    const { where = {}, search = '', sort, page, include } = query;
    const condition = conditionOf(where);
    const fits = this.#asked(entity, condition);

    const isAsked = this.#searchOf(entity, search, () => {
      const paths = this.#engine.domain.search[entity];

      if (paths === undefined) {
        throw new Error(`"${entity}" has no \`search\`: nothing says where a text is looked for.`);
      }

      return paths;
    });

    const rows = this.evaluator.rows;
    const order = orderOf(sort).length === 0 ? orderOf(this.evaluator.entity(entity).sort) : orderOf(sort);
    const asked = this.#storedPart(entity, condition);
    const allowed = this.#readable(entity);
    const stored = [asked.where, allowed.where].filter((each) => each !== undefined);
    const storedWhere: { where?: StoredCondition } = stored.length === 0
      ? {}
      : { where: stored.length === 1 && stored[0] !== undefined ? stored[0] : { kind: 'and', conditions: stored } };
    const storedSort = storedOrder(this.evaluator.entity(entity), order, {
      seesRestricted: this.#rights === undefined,
    });
    const records = (found: readonly Row[]) => this.#records(entity, found, include);

    // All of it is the store's matter: it gives the page alone.
    if (asked.isWhole && allowed.isWhole && search.trim() === '' && storedSort !== undefined) {
      const found = await rows.query(entity, {
        ...storedWhere,
        sort: storedSort,
        ...(page === undefined ? {} : { page }),
      });

      return {
        records: await records(found),
        total: page === undefined ? found.length : await rows.count(entity, storedWhere),
      };
    }

    // Else the store gives what may fit, and the rest is asked of each record.
    const found = await filterBy(
      await rows.query(entity, storedWhere),
      async (row) => (await this.#rights?.reads(entity, row)) !== false && (await fits(row)) && isAsked(row),
    );

    return {
      records: await records(pageOf(await this.evaluator.sorted(entity, found, order, this.#rights), page)),
      total: found.length,
    };
  }

  async #records(entity: string, rows: readonly Row[], include?: AnyInclude): Promise<readonly RowValues[]> {
    return mapAll(rows, (row) => this.record(entity, row, include));
  }

  // The part of a query's `where` that asks stored fields, as this reader may ask them.
  #storedPart(entity: string, condition: Condition): StoredPart {
    const filters = this.#engine.domain.filters[entity] ?? {};

    return storedPart(this.#engine.domain, this.evaluator.entity(entity), condition, {
      isFilter: (name) => Object.hasOwn(filters, name),
      seesRestricted: this.#rights === undefined,
    });
  }

  // What of the right to read a store answers. Nobody's right is no record's.
  #readable(entity: string): StoredPart {
    const by = this.#rights === undefined ? true : this.#rights.readsBy(entity);

    return by === true
      ? { isWhole: true }
      : by === undefined || by === false
      ? { isWhole: false }
      : storedPart(this.#engine.domain, this.evaluator.entity(entity), by, { seesRestricted: true });
  }

  // What a query's `where` asks of a record: by path as this reader sees it, and the entity's
  // filters by their names.
  #asked(entity: string, condition: Condition): (row: Row) => Promise<boolean> {
    switch (condition.kind) {
      case 'exists':
        throw new Error('A query asks for other records by a filter of the entity, not by `exists()`.');

      case 'not': {
        const fits = this.#asked(entity, condition.condition);

        return async (row) => !(await fits(row));
      }

      case 'and':
      case 'or': {
        const all = condition.conditions.map((each) => this.#asked(entity, each));

        return condition.kind === 'and'
          ? (row) => everyOf(all, (fits) => fits(row))
          : (row) => someOf(all, (fits) => fits(row));
      }

      case 'where': {
        const filters = this.#engine.domain.filters[entity] ?? {};
        const asked = Object.entries(condition.where);
        const byPath = Object.fromEntries(asked.filter(([name]) => !Object.hasOwn(filters, name)));
        const named = asked.flatMap(([name, value]) => {
          const filter = Object.hasOwn(filters, name) ? filters[name] : undefined;

          return filter === undefined
            ? []
            : [{ condition: filter.condition, given: given(filter.type.parse(value), name) }];
        });

        for (const path of Object.keys(byPath)) {
          this.evaluator.checkQueryable(entity, path);
        }

        return async (row) =>
          (await this.evaluator.matches(entity, row, byPath, this.#rights))
          && everyOf(named, ({ condition: filter, given: value }) =>
            this.evaluator.holds(filter, { entity, row }, { given: value }, this.#rights));
      }
    }
  }

  async get(entity: string, id: string, include?: AnyInclude): Promise<RowValues | undefined> {
    const row = await this.evaluator.rows.get(entity, id);

    return row === undefined || (await this.#rights?.reads(entity, row)) === false
      ? undefined
      : this.record(entity, row, include);
  }

  /** Like `get`, but one that is not there throws. */
  async existing(entity: string, id: string, include?: AnyInclude): Promise<RowValues> {
    const record = await this.get(entity, id, include);

    if (record === undefined) {
      throw new DataError({ kind: 'notFound' });
    }

    return record;
  }

  /** The records a relation may point to, each only with the fields that are shown. */
  async choices(
    entity: string,
    name: string,
    { id, values, show, search = '', page }: AnyChoicesQuery,
  ): Promise<{ records: readonly RowValues[]; total: number }> {
    const target = targetOf(fieldAt(this.#engine.domain.model, entity, name));

    if (target === undefined) {
      throw new Error(`"${entity}.${name}" is no relation.`);
    }

    const row = { id: '', version: '', position: 0, values: readFields(this.#fieldsOf(entity), values, '', []) };
    const isAsked = this.#searchOf(target, search, () => show);
    // What the record itself is does not count against it: a member's own place on the board.
    const others = id === undefined ? this.evaluator : this.evaluator.without(entity, id);
    const found = await filterBy(
      await this.evaluator.rows.all(target),
      async (each) =>
        (await this.#isShown(target, each, show)) && (await others.mayPointTo(entity, row, name, each))
        && isAsked(each),
    );
    const shown = pageOf(await this.evaluator.sorted(target, found, orderOf(show[0]), this.#rights), page);

    return { records: await mapAll(shown, (each) => this.#related(target, each, show)), total: found.length };
  }

  /** A record with all its values: a user's with its rights, and without what they may not see. */
  async record(entity: string, row: Row, include: AnyInclude = {}): Promise<RowValues> {
    await this.#provide(entity, row, Object.keys(this.#fieldsOf(entity)));

    const seen = await this.evaluator.view(entity, row, this.#rights, this.#leftOut(entity));
    const { hidden, ...values } = seen;
    const related: [string, unknown][] = [];

    for (const [name, fields = []] of Object.entries(include)) {
      const target = targetOf(fieldAt(this.#engine.domain.model, entity, name));

      if (target === undefined) {
        throw new Error(`"${entity}.${name}" is no relation: nothing of it is included.`);
      }

      const read = async (id: unknown) => {
        const other = await this.evaluator.rows.get(target, id);

        return other !== undefined && (await this.#isShown(target, other, fields))
          ? this.#related(target, other, fields)
          : undefined;
      };

      const value = values[name];
      const all = await mapAll([value].flat(), read);

      related.push([name, Array.isArray(value) ? all.filter((each) => each !== undefined) : all[0]]);
    }

    return {
      ...withoutEmpty(values),
      ...(this.#rights === undefined ? {} : { hidden, can: await this.#can(entity, row, seen) }),
      related: Object.fromEntries(related),
    };
  }

  // A user sees a record another one names if they may read it, or if all that is asked of it is open.
  async #isShown(entity: string, row: Row, fields: readonly string[]): Promise<boolean> {
    const rights = this.#rights;

    return rights === undefined
      || ((await everyOf(fields, (each) => rights.seesRelated(entity, row, each)))
        && (fields.length > 0 || rights.reads(entity, row)));
  }

  async #related(entity: string, row: Row, fields: readonly string[]): Promise<RowValues> {
    await this.#provide(entity, row, fields);

    const values: [string, unknown][] = [];

    for (const each of ['id', ...fields.filter((name) => !this.#leftOut(entity).includes(name))]) {
      const value = await this.evaluator.valueOf(entity, row, each, this.#rights);

      values.push([each, value === HIDDEN ? undefined : value]);
    }

    return withoutEmpty(Object.fromEntries(values));
  }

  async #can(entity: string, row: Row, seen: RowValues): Promise<RowValues> {
    const rights = this.#rights;
    const names = Object.keys(this.#fieldsOf(entity));
    const actions = Object.values(this.#engine.domain.actions[entity] ?? {}).filter(({ on }) => on === 'record');
    const can: Record<string, unknown> = {};

    for (const { name, when } of actions) {
      can[name] = (await rights?.may({ action: name }, entity, row)) !== false
        && (when === undefined || when(seen as never));
    }

    return {
      ...can,
      update: (await rights?.may('update', entity, row)) !== false,
      remove: (await rights?.may('remove', entity, row)) !== false,
      locked: rights === undefined
        ? []
        : await filterBy(names, async (name) => !(await rights.mayChange(entity, row, name))),
    };
  }

  /** Whether an action is possible with a record as it is now, by the description's `when`. */
  async isPossible(entity: string, row: Row, action: string): Promise<boolean> {
    const { when } = this.#engine.domain.actions[entity]?.[action] ?? {};

    return when === undefined || when(await this.evaluator.view(entity, row, this.#rights) as never);
  }

  // The values of `provided()`, before the record is made of all.
  async #provide(entity: string, row: Row, names: readonly string[]): Promise<void> {
    if (this.#isForProvider) {
      return;
    }

    const provided = this.#engine.provided.get(entity) ?? {};
    const asked = names.filter((name) => Object.hasOwn(provided, name));

    for (const name of asked) {
      const own = new Reader(this.#engine, this.evaluator, undefined, true);
      const tx = {
        find: (other: AnyEntity, query?: AnyQuery) => own.find(other.name, query),
        get: (other: AnyEntity, id: string, options?: { include?: AnyInclude }) =>
          own.existing(other.name, id, options?.include),
      };

      const value = await provided[name]?.({ record: await own.record(entity, row), tx } as never);

      this.evaluator.provided.set(this.evaluator.providedKey(entity, row, name), value);
    }
  }

  #leftOut(entity: string): readonly string[] {
    return this.#isForProvider ? Object.keys(this.#engine.provided.get(entity) ?? {}) : [];
  }

  // Each word of the text is in one of the fields.
  #searchOf(entity: string, text: string, pathsOf: () => readonly string[]): (row: Row) => Promise<boolean> {
    const words = text.toLowerCase().split(/\s+/).filter(Boolean);

    if (words.length === 0) {
      return async () => true;
    }

    const paths = pathsOf();

    return async (row) => {
      const texts: string[] = [];

      for (const path of paths) {
        const value = await this.evaluator.valueAt(entity, row, path, this.#rights);

        if (value !== HIDDEN && !isBlank(value)) {
          texts.push(...[value].flat().map((each) => String(each).toLowerCase()));
        }
      }

      return words.every((word) => texts.some((each) => each.includes(word)));
    };
  }

  #fieldsOf(entity: string): Fields {
    return this.evaluator.entity(entity).fields as Fields;
  }
}

const withoutEmpty = (values: RowValues): RowValues =>
  Object.fromEntries(Object.entries(values).filter(([, value]) => value !== undefined));

const pageOf = <T>(all: readonly T[], page: PageOptions | undefined): readonly T[] =>
  page === undefined ? all : all.slice(page.offset, page.offset + page.limit);

function given(result: unknown, filter: string): unknown {
  const { ok, value } = result as { ok: boolean; value?: unknown };

  if (!ok) {
    throw new RangeError(`This is no value of the filter "${filter}".`);
  }

  return value;
}

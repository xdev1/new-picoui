import type { AnyEntity, AnyWhere, Fields, Server } from '../api/index.js';
import { isBlank } from '../reading/compare.js';
import { fieldAt } from '../reading/paths.js';
import { readFields } from '../reading/read.js';
import { DataError } from './data-error.js';
import type { Order } from './evaluate.js';
import { Evaluator, HIDDEN } from './evaluate.js';
import type { UserRights } from './rights.js';
import type { Row, RowValues } from './tables.js';

export type { AnyChoicesQuery, AnyInclude, AnyQuery };
export { Reader };

type AnyInclude = Readonly<Record<string, readonly string[] | undefined>>;

type PageOptions = { readonly offset: number; readonly limit: number };

/** A query as it is read at run time. */
type AnyQuery = {
  readonly where?: AnyWhere;
  readonly search?: string;
  readonly sort?: string | Readonly<Record<string, 'asc' | 'desc' | undefined>>;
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

/** Reads the stored records, for the server's own code or as one user sees them (`rights`). */
class Reader {
  readonly evaluator: Evaluator;
  readonly #server: Server;
  readonly #rights: UserRights | undefined;
  // For a provider: its records are without provided values, else they would ask each other without end.
  readonly #isForProvider: boolean;

  constructor(server: Server, evaluator: Evaluator, rights?: UserRights, isForProvider = false) {
    this.#server = server;
    this.evaluator = evaluator;
    this.#rights = rights;
    this.#isForProvider = isForProvider;
  }

  async find(entity: string, query: AnyQuery = {}): Promise<{ records: readonly RowValues[]; total: number }> {
    const { where = {}, search = '', sort, page, include } = query;
    const filters = this.#server.domain.filters[entity] ?? {};
    const asked = Object.entries(where);
    const conditions = Object.fromEntries(asked.filter(([name]) => !Object.hasOwn(filters, name)));
    const named = asked.flatMap(([name, value]) => {
      const filter = Object.hasOwn(filters, name) ? filters[name] : undefined;

      return filter === undefined
        ? []
        : [{ condition: filter.condition, given: given(filter.type.parse(value), name) }];
    });

    for (const path of Object.keys(conditions)) {
      this.evaluator.checkQueryable(entity, path);
    }

    const isAsked = this.#searchOf(entity, search, () => {
      const paths = this.#server.domain.search[entity];

      if (paths === undefined) {
        throw new Error(`"${entity}" has no \`search\`: nothing says where a text is looked for.`);
      }

      return paths;
    });

    const found = this.evaluator.tables.all(entity).filter((row) =>
      this.#rights?.reads(entity, row) !== false
      && this.evaluator.matches(entity, row, conditions, this.#rights)
      && named.every(({ condition, given }) => this.evaluator.holds(condition, { entity, row }, { given }))
      && isAsked(row)
    );

    const rows = pageOf(this.evaluator.sorted(entity, found, orderOf(sort), this.#rights), page);

    return { records: await Promise.all(rows.map((row) => this.record(entity, row, include))), total: found.length };
  }

  async get(entity: string, id: string, include?: AnyInclude): Promise<RowValues | undefined> {
    const row = this.evaluator.tables.get(entity, id);

    return row === undefined || this.#rights?.reads(entity, row) === false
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
    const { target } = fieldAt(this.#server.domain.model, entity, name);

    if (target === undefined) {
      throw new Error(`"${entity}.${name}" is no relation.`);
    }

    const row = { id: '', version: '', position: 0, values: readFields(this.#fieldsOf(entity), values, '', []) };
    const isAsked = this.#searchOf(target, search, () => show);
    // What the record itself is does not count against it: a member's own place on the board.
    const others = id === undefined ? this.evaluator : this.evaluator.without(entity, id);
    const found = this.evaluator.tables.all(target).filter((each) =>
      this.#isShown(target, each, show) && others.mayPointTo(entity, row, name, each) && isAsked(each)
    );
    const rows = this.evaluator.sorted(target, found, orderOf(show[0]), this.#rights);

    return {
      records: await Promise.all(pageOf(rows, page).map((each) => this.#related(target, each, show))),
      total: found.length,
    };
  }

  /** A record with all its values: a user's with its rights, and without what they may not see. */
  async record(entity: string, row: Row, include: AnyInclude = {}): Promise<RowValues> {
    await this.#provide(entity, row, Object.keys(this.#fieldsOf(entity)));

    const { hidden, ...values } = this.evaluator.view(entity, row, this.#rights, this.#leftOut(entity));
    const related = await Promise.all(
      Object.entries(include).map(async ([name, fields = []]) => {
        const { target } = fieldAt(this.#server.domain.model, entity, name);

        if (target === undefined) {
          throw new Error(`"${entity}.${name}" is no relation: nothing of it is included.`);
        }

        const read = async (id: unknown) => {
          const other = this.evaluator.tables.get(target, id);

          return other !== undefined && this.#isShown(target, other, fields)
            ? this.#related(target, other, fields)
            : undefined;
        };

        const value = values[name];

        return [
          name,
          Array.isArray(value)
            ? (await Promise.all(value.map(read))).filter((each) => each !== undefined)
            : await read(value),
        ];
      }),
    );

    return {
      ...withoutEmpty(values),
      ...(this.#rights === undefined ? {} : { hidden, can: this.#can(entity, row) }),
      related: Object.fromEntries(related),
    };
  }

  // A user sees a record another one names if they may read it, or if all that is asked of it is open.
  #isShown(entity: string, row: Row, fields: readonly string[]): boolean {
    return fields.every((each) => this.#rights?.seesRelated(entity, row, each) !== false)
      && (fields.length > 0 || this.#rights?.reads(entity, row) !== false);
  }

  async #related(entity: string, row: Row, fields: readonly string[]): Promise<RowValues> {
    await this.#provide(entity, row, fields);

    return withoutEmpty(
      Object.fromEntries(['id', ...fields.filter((each) => !this.#leftOut(entity).includes(each))].map((each) => {
        const value = this.evaluator.valueOf(entity, row, each, this.#rights);

        return [each, value === HIDDEN ? undefined : value];
      })),
    );
  }

  #can(entity: string, row: Row): RowValues {
    const rights = this.#rights;
    const names = Object.keys(this.#fieldsOf(entity));
    const actions = Object.values(this.#server.domain.actions[entity] ?? {});
    const mayWrite = rights?.may('write', entity, row) !== false;

    return {
      ...Object.fromEntries(actions.map(({ name }) => [name, this.mayRun(entity, row, name)])),
      update: mayWrite,
      remove: mayWrite,
      locked: names.filter((name) => rights?.mayChange(entity, row, name) === false),
    };
  }

  /** Whether the user may run an action with a record as it is now. */
  mayRun(entity: string, row: Row, action: string): boolean {
    return this.#rights?.may({ action }, entity, row) !== false && this.isPossible(entity, row, action);
  }

  isPossible(entity: string, row: Row, action: string): boolean {
    const { when } = this.#server.domain.actions[entity]?.[action] ?? {};

    return when === undefined || when(this.evaluator.view(entity, row, this.#rights) as never);
  }

  // The values of `provided()`, before the record is made of all.
  async #provide(entity: string, row: Row, names: readonly string[]): Promise<void> {
    if (this.#isForProvider) {
      return;
    }

    const provided = this.#server.provided.get(entity) ?? {};
    const asked = names.filter((name) => Object.hasOwn(provided, name));

    await Promise.all(asked.map(async (name) => {
      const own = new Reader(this.#server, this.evaluator, undefined, true);
      const tx = {
        find: (other: AnyEntity, query?: AnyQuery) => own.find(other.name, query),
        get: (other: AnyEntity, id: string, options?: { include?: AnyInclude }) =>
          own.existing(other.name, id, options?.include),
      };

      const value = await provided[name]?.({ record: await own.record(entity, row), tx } as never);

      this.evaluator.provided.set(this.evaluator.providedKey(entity, row, name), value);
    }));
  }

  #leftOut(entity: string): readonly string[] {
    return this.#isForProvider ? Object.keys(this.#server.provided.get(entity) ?? {}) : [];
  }

  // Each word of the text is in one of the fields.
  #searchOf(entity: string, text: string, pathsOf: () => readonly string[]): (row: Row) => boolean {
    const words = text.toLowerCase().split(/\s+/).filter(Boolean);

    if (words.length === 0) {
      return () => true;
    }

    const paths = pathsOf();

    return (row) => {
      const texts = paths.flatMap((path) => {
        const value = this.evaluator.valueAt(entity, row, path, this.#rights);

        return value === HIDDEN || isBlank(value) ? [] : [value].flat().map((each) => String(each).toLowerCase());
      });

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

function orderOf(sort: AnyQuery['sort']): Order | undefined {
  const order = typeof sort === 'string'
    ? [[sort, 'asc'] as const]
    : Object.entries(sort ?? {}).flatMap((
      [path, direction],
    ) => (direction === undefined ? [] : [[path, direction] as const]));

  return order.length === 0 ? undefined : order;
}

function given(result: unknown, filter: string): unknown {
  const { ok, value } = result as { ok: boolean; value?: unknown };

  if (!ok) {
    throw new RangeError(`This is no value of the filter "${filter}".`);
  }

  return value;
}

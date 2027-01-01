import type {
  AnyEntity,
  Fields,
  Model,
  StoreAnswer,
  StoredRow,
  StoreQuery,
  StoreReader,
  StoreTest,
  StoreTransaction,
} from '../api/index.js';
import { QueryError } from '../reading/check-condition.js';
import { fieldsToJson } from '../reading/json.js';
import { ownOf } from '../reading/own.js';
import { isObject, readFields } from '../reading/read.js';
import { all, constant, id as rowId, testOf } from './tests.js';

export type { Answered, AnsweredRows, Row, RowQuestion, RowValues };
export { Rows, storedFieldsOf, storedOf };

type RowValues = Readonly<Record<string, unknown>>;

/** A stored record with its values as the engine works with them. Never changed in place. */
type Row = {
  readonly id: string;
  readonly version: string;
  /** Its place among the records of the same parent, or when it was made. */
  readonly position: number;
  readonly values: RowValues;
};

/** A row with what was asked of it besides, in its stored form. */
type Answered = { readonly row: Row; readonly selected: RowValues };

type AnsweredRows = { readonly rows: readonly Answered[]; readonly total: number };

/** What is asked of rows that are named by their ids. */
type RowQuestion = Pick<StoreQuery, 'select'> & {
  /** Only those it holds for. */
  readonly where?: StoreTest;
};

// The questions of one kind that came at the same moment, and the one answer to all of them.
type Batch = { readonly ids: Set<string>; readonly answer: Promise<ReadonlyMap<string, Answered>> };

const storedFields = new WeakMap<AnyEntity, Fields>();
const rows = new WeakMap<StoredRow, Row>();

/** The fields of an entity that are stored: not the computed ones. */
function storedFieldsOf(entity: AnyEntity): Fields {
  return storedFields.getOrInsertComputed(
    entity,
    () => Object.fromEntries(Object.entries(entity.fields as Fields).filter(([, { computed }]) => !computed)) as Fields,
  );
}

// A stored row with its values read. The same one for the same stored row.
const rowOf = (fields: Fields, stored: StoredRow): Row =>
  rows.getOrInsertComputed(
    stored,
    () => Object.freeze({ ...stored, values: readFields(fields, stored.values, '', []) }),
  );

const storedOf = (fields: Fields, row: Row): StoredRow =>
  Object.freeze({ ...row, values: fieldsToJson(fields, row.values) });

/**
 * The rows of a store for one request or one transaction. An answer is kept until a row it was made
 * of may have changed, so the same question costs the store one answer.
 */
class Rows {
  readonly #model: Model;
  readonly #store: StoreReader | StoreTransaction;
  // Each with the entities it was made of.
  readonly #answers = new Map<string, { readonly of: ReadonlySet<string>; readonly answer: Promise<unknown> }>();
  readonly #batches = new Map<string, Batch>();

  constructor(model: Model, store: StoreReader | StoreTransaction) {
    this.#model = model;
    this.#store = store;
  }

  /** The answer to a query, its rows read. Without a `total` it is that of the rows given. */
  rows(query: StoreQuery): Promise<AnsweredRows> {
    const fields = storedFieldsOf(this.#entity(query.entity));

    return this.#kept(JSON.stringify(query), query, async () => {
      const { rows: found, total = found.length }: StoreAnswer = await this.#store.rows(query);

      return { rows: found.map(({ row, selected }) => ({ row: rowOf(fields, row), selected })), total };
    });
  }

  /** The rows with these ids, by them. */
  async byIds(
    entity: string,
    ids: Iterable<unknown>,
    { select, where }: RowQuestion = {},
  ): Promise<ReadonlyMap<string, Answered>> {
    const asked = [...new Set(ids)].filter((each) => typeof each === 'string');

    if (asked.length === 0) {
      return new Map();
    }

    const { rows: found } = await this.rows({
      entity,
      where: testOf(all([
        { kind: 'compare', value: rowId, operator: 'equals', with: constant(asked) },
        where ?? true,
      ])),
      ...(select === undefined ? {} : { select }),
    });

    return new Map(found.map((each) => [each.row.id, each]));
  }

  /** The row with an id. What is asked at the same moment is one query. */
  byId(entity: string, id: unknown, question: RowQuestion = {}): Promise<Answered | undefined> {
    this.#entity(entity);

    if (typeof id !== 'string') {
      return Promise.resolve(undefined);
    }

    const kind = JSON.stringify([entity, question]);

    return this.#kept(`${id} ${kind}`, { entity, ...question }, async () => {
      const batch = this.#batches.getOrInsertComputed(kind, () => {
        const ids = new Set<string>();
        const answer = new Promise<void>((resolve) => queueMicrotask(resolve)).then(() => {
          this.#batches.delete(kind);

          return this.byIds(entity, ids, question);
        });

        return { ids, answer };
      });

      batch.ids.add(id);

      return (await batch.answer).get(id);
    });
  }

  async get(entity: string, id: unknown): Promise<Row | undefined> {
    return (await this.byId(entity, id))?.row;
  }

  /** Writes rows; without any, the store is not called. */
  async put(entity: string, rows: readonly Row[]): Promise<void> {
    const fields = storedFieldsOf(this.#entity(entity));

    if (rows.length > 0) {
      await this.#changing().put(entity, rows.map((row) => storedOf(fields, row)));
      this.#forget(entity);
    }
  }

  /** Deletes the rows with these ids; without any, the store is not called. */
  async delete(entity: string, ids: readonly string[]): Promise<void> {
    if (ids.length > 0) {
      await this.#changing().delete(entity, ids);
      this.#forget(entity);
    }
  }

  #kept<R>(key: string, question: object, ask: () => Promise<R>): Promise<R> {
    return this.#answers
      .getOrInsertComputed(key, () => ({ of: entitiesOf(question), answer: ask() }))
      .answer as Promise<R>;
  }

  #changing(): StoreTransaction {
    if (!('put' in this.#store)) {
      throw new Error('Nothing is changed outside a transaction.');
    }

    return this.#store;
  }

  #forget(entity: string): void {
    for (const [key, { of }] of this.#answers) {
      if (of.has(entity)) {
        this.#answers.delete(key);
      }
    }
  }

  #entity(name: string): AnyEntity {
    const found = ownOf(this.#model.entities, name);

    if (found === undefined) {
      throw new QueryError('entity', 'entity', `The entity "${name}" is not in the model.`);
    }

    return found;
  }
}

// Every entity a query reads: its own, and those of its tests and values.
function entitiesOf(question: unknown, found = new Set<string>()): ReadonlySet<string> {
  if (Array.isArray(question)) {
    for (const each of question) {
      entitiesOf(each, found);
    }
  } else if (isObject(question)) {
    if (typeof question['entity'] === 'string') {
      found.add(question['entity']);
    }

    entitiesOf(Object.values(question), found);
  }

  return found;
}

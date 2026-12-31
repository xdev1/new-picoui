import type { Model, StoredQuery, StoredRow, StoreReader, StoreTransaction } from '../api/index.js';
import { rowOf, storedFieldsOf, storedOf } from './stored.js';

export type { Row, RowValues };
export { Rows };

type RowValues = Readonly<Record<string, unknown>>;

/** A stored record with its values as the engine works with them. Never changed in place. */
type Row = {
  readonly id: string;
  readonly version: string;
  /** Its place among the records of the same parent. */
  readonly position: number;
  readonly values: RowValues;
};

type Hidden = { readonly entity: string; readonly id: string };

// The questions of one kind that came at the same moment, and the one answer to all of them: its
// rows by the id each was asked for, so finding one's own costs no look through all of them.
type Batch = { readonly ids: string[]; readonly answer: Promise<ReadonlyMap<unknown, readonly StoredRow[]>> };

/**
 * The rows of a store for one request or one transaction. What was asked is kept until a row of its
 * entity changes, so the same question costs the store one answer.
 *
 * Questions for one row each (a record by its id, the rows that point to a record) that come at
 * the same moment are asked together, as one query for all of them: a list of records costs the
 * store a question per kind, not per record.
 */
class Rows {
  readonly #model: Model;
  readonly #store: StoreReader | StoreTransaction;
  readonly #hidden: Hidden | undefined;
  readonly #byId = new Map<string, Map<string, Promise<Row | undefined>>>();
  readonly #found = new Map<string, Map<string, Promise<readonly Row[]>>>();
  readonly #batches = new Map<string, Batch>();

  constructor(model: Model, store: StoreReader | StoreTransaction, hidden?: Hidden) {
    this.#model = model;
    this.#store = store;
    this.#hidden = hidden;
  }

  get(entity: string, id: unknown): Promise<Row | undefined> {
    const fields = this.#fieldsOf(entity);

    if (typeof id !== 'string' || (this.#hidden?.entity === entity && this.#hidden.id === id)) {
      return Promise.resolve(undefined);
    }

    return this.#byId
      .getOrInsertComputed(entity, () => new Map())
      .getOrInsertComputed(id, async () => {
        const [stored] = await this.#together(
          `get ${entity}`,
          id,
          async (ids) => {
            const [first = ''] = ids;

            if (ids.length === 1) {
              const one = await this.#store.get(entity, first);

              return one === undefined ? [] : [one];
            }

            return this.#store.rows(entity, { where: { kind: 'where', where: { id: { in: ids } } } });
          },
          (each) => [each.id],
        );

        return stored && rowOf(fields, stored);
      });
  }

  /** The rows a stored query finds. */
  query(entity: string, query: StoredQuery = {}): Promise<readonly Row[]> {
    const fields = this.#fieldsOf(entity);

    return this.#found
      .getOrInsertComputed(entity, () => new Map())
      .getOrInsertComputed(JSON.stringify(query), async () => {
        const rows = (await this.#store.rows(entity, query)).map((stored) => rowOf(fields, stored));

        return this.#hidden?.entity === entity ? rows.filter(({ id }) => id !== this.#hidden?.id) : rows;
      });
  }

  count(entity: string, query: StoredQuery = {}): Promise<number> {
    return this.#store.count(entity, query);
  }

  /** All rows of an entity, in the order they were created. */
  all(entity: string): Promise<readonly Row[]> {
    return this.query(entity);
  }

  /** The rows whose relation `field` points to a record. */
  pointingTo(entity: string, field: string, id: string): Promise<readonly Row[]> {
    const fields = this.#fieldsOf(entity);
    const where = (asked: unknown): StoredQuery => ({ where: { kind: 'where', where: { [field]: asked } } });

    return this.#found
      .getOrInsertComputed(entity, () => new Map())
      .getOrInsertComputed(JSON.stringify(where(id)), async () => {
        const found = await this.#together(
          `rows ${entity} ${field}`,
          id,
          (ids) => this.#store.rows(entity, where(ids.length === 1 ? ids[0] : { in: ids })),
          (stored) => [stored.values[field]].flat(),
        );

        return found
          .filter((stored) => !(this.#hidden?.entity === entity && this.#hidden.id === stored.id))
          .map((stored) => rowOf(fields, stored));
      });
  }

  // One answer for all that ask the same kind of question before the next moment; each gets the
  // rows that have its id among their `keysOf`.
  async #together(
    kind: string,
    id: string,
    ask: (ids: readonly string[]) => Promise<readonly StoredRow[]>,
    keysOf: (row: StoredRow) => readonly unknown[],
  ): Promise<readonly StoredRow[]> {
    const batch = this.#batches.getOrInsertComputed(kind, () => {
      const ids: string[] = [];
      const answer = new Promise<void>((resolve) => queueMicrotask(resolve)).then(async () => {
        this.#batches.delete(kind);

        const byKey = new Map<unknown, StoredRow[]>();

        for (const row of await ask([...new Set(ids)])) {
          for (const key of new Set(keysOf(row))) {
            byKey.getOrInsertComputed(key, () => []).push(row);
          }
        }

        return byKey;
      });

      return { ids, answer };
    });

    batch.ids.push(id);

    return (await batch.answer).get(id) ?? [];
  }

  async put(entity: string, row: Row): Promise<void> {
    await this.#changing().put(entity, storedOf(this.#fieldsOf(entity), row));
    this.#forget(entity);
  }

  async delete(entity: string, id: string): Promise<void> {
    await this.#changing().delete(entity, id);
    this.#forget(entity);
  }

  /** The same rows but one. */
  without(entity: string, id: string): Rows {
    return new Rows(this.#model, this.#store, { entity, id });
  }

  #changing(): StoreTransaction {
    if (!('put' in this.#store)) {
      throw new Error('Nothing is changed outside a transaction.');
    }

    return this.#store;
  }

  #forget(entity: string): void {
    this.#byId.delete(entity);
    this.#found.delete(entity);
  }

  #fieldsOf(entity: string) {
    const found = this.#model.entities[entity];

    if (found === undefined) {
      throw new Error(`The entity "${entity}" is not in the model.`);
    }

    return storedFieldsOf(found);
  }
}

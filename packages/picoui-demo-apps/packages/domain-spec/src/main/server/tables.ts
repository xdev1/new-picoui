import type { Model } from '../api/index.js';

export type { Row, RowValues };
export { Tables };

type RowValues = Readonly<Record<string, unknown>>;

/** A stored record: its own values, not the computed ones. Never changed in place. */
type Row = {
  readonly id: string;
  readonly version: string;
  /** Its place among the records of the same parent. */
  readonly position: number;
  readonly values: RowValues;
};

const noRows: readonly Row[] = [];

/** The stored records of every entity, in the order they were created. */
class Tables {
  readonly #rows: ReadonlyMap<string, Map<string, Row>>;
  // By a relation's value, made when it is asked for; gone with the next change of the entity.
  readonly #pointers = new Map<string, Map<string, ReadonlyMap<string, readonly Row[]>>>();

  constructor(entities: readonly string[], rows?: ReadonlyMap<string, ReadonlyMap<string, Row>>) {
    this.#rows = new Map(entities.map((each) => [each, new Map(rows?.get(each))]));
  }

  static of({ entities }: Model): Tables {
    return new Tables(Object.keys(entities));
  }

  /** A copy to change: the rows themselves are shared. */
  copy(): Tables {
    return new Tables([...this.#rows.keys()], this.#rows);
  }

  all(entity: string): readonly Row[] {
    return [...this.#table(entity).values()];
  }

  get(entity: string, id: unknown): Row | undefined {
    return typeof id === 'string' ? this.#table(entity).get(id) : undefined;
  }

  put(entity: string, row: Row): void {
    this.#table(entity).set(row.id, row);
    this.#pointers.delete(entity);
  }

  delete(entity: string, id: string): void {
    this.#table(entity).delete(id);
    this.#pointers.delete(entity);
  }

  /** The records whose relation `field` points to a record. */
  pointingTo(entity: string, field: string, id: string): readonly Row[] {
    return this.#pointers
      .getOrInsertComputed(entity, () => new Map())
      .getOrInsertComputed(field, () => {
        const byTarget = new Map<string, Row[]>();

        for (const row of this.#table(entity).values()) {
          for (const target of new Set([row.values[field]].flat())) {
            if (typeof target === 'string') {
              byTarget.getOrInsertComputed(target, () => []).push(row);
            }
          }
        }

        return byTarget;
      })
      .get(id) ?? noRows;
  }

  #table(entity: string): Map<string, Row> {
    const table = this.#rows.get(entity);

    if (table === undefined) {
      throw new Error(`The entity "${entity}" is not in the model.`);
    }

    return table;
  }
}

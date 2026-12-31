import type { StoredRow, StoreTest, StoreValue } from '../api/index.js';
import { isBlank } from '../reading/compare.js';
import { answerQuery, fitsTest, typeOf } from './reference.js';
import type { Rows } from './rows.js';
import { compare, constant } from './tests.js';

export { DraftRow };

/**
 * A row that is not stored: a form's values, or what is known of a record that may be created. What
 * is asked of it is read here, what is asked of other rows is asked of the store.
 */
class DraftRow {
  readonly #rows: Rows;
  readonly #row: StoredRow;

  /** `values`: in their stored form. */
  constructor(rows: Rows, values: StoredRow['values']) {
    this.#rows = rows;
    this.#row = { id: '', version: '', position: 0, values };
  }

  /** A value's list, in its stored form. */
  async values(value: StoreValue): Promise<readonly unknown[]> {
    switch (value.kind) {
      // It has none yet.
      case 'id':
        return [];

      case 'field': {
        const { rows } = answerQuery(() => [this.#row], { entity: '', select: { it: value } });
        const found = rows[0]?.selected['it'];

        return Array.isArray(found) && value.type !== 'json' ? found : isBlank(found) ? [] : [found];
      }

      case 'related': {
        const { by, entity, where, value: inner } = value;
        const ids = await this.values(by);
        const found = await this.#rows.byIds(entity, ids, {
          select: { it: inner },
          ...(where === undefined ? {} : { where }),
        });

        return ids.flatMap((each) => {
          const read = found.get(String(each))?.selected['it'];

          return isBlank(read) ? [] : [read].flat();
        });
      }

      // No other row points to it.
      case 'others':
        return value.take === 'count' || value.take === 'sum' ? [0] : [];

      case 'guarded':
        return (await this.holds(value.where)) ? this.values(value.value) : [];
    }
  }

  async holds(test: StoreTest): Promise<boolean> {
    switch (test.kind) {
      case 'compare': {
        const { value, operator, with: operand } = test;
        const others = operand.kind === 'constant' ? operand.values : await this.values(operand.value);

        return fitsTest(typeOf(value), await this.values(value), operator, others);
      }

      case 'empty':
        return (await this.values(test.value)).length === 0;

      case 'exists': {
        const { rows } = await this.#rows.rows({
          entity: test.entity,
          where: await this.#known(test.where, 1),
          page: { offset: 0, limit: 1 },
        });

        return rows.length > 0;
      }

      case 'not':
        return !(await this.holds(test.test));

      case 'and':
        return (await Promise.all(test.tests.map((each) => this.holds(each)))).every(Boolean);

      case 'or':
        return (await Promise.all(test.tests.map((each) => this.holds(each)))).some(Boolean);
    }
  }

  // A test of other rows with this row's values in the place of what refers to it, `up` rows
  // around.
  async #known(test: StoreTest, up: number): Promise<StoreTest> {
    switch (test.kind) {
      case 'compare':
        return test.with.kind === 'outer' && test.with.up === up
          ? compare(test.value, test.operator, constant(await this.values(test.with.value)))
          : test;

      case 'exists':
        return { ...test, where: await this.#known(test.where, up + 1) };

      case 'not':
        return { kind: 'not', test: await this.#known(test.test, up) };

      case 'and':
      case 'or':
        return { kind: test.kind, tests: await Promise.all(test.tests.map((each) => this.#known(each, up))) };

      default:
        return test;
    }
  }
}

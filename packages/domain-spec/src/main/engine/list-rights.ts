import type { AnyWhere, CheckedCondition, Engine, Fields } from '../api/index.js';
import { conditionLeaves } from '../reading/check-condition.js';
import { targetOf } from '../reading/fields.js';
import { ownOf } from '../reading/own.js';
import { partsOf } from '../reading/paths.js';
import { DraftRow } from './draft-row.js';
import type { Reader } from './reader.js';
import type { Right } from './rights.js';

export { ListRights };

/**
 * What a user can do beside the records of a list: create one, run an action of the entity. The
 * list's `where` says what a new record would be like; what it does not say counts for the user.
 */
class ListRights {
  readonly #engine: Engine;
  readonly #reader: Reader;

  /** `reader`: the user's. */
  constructor(engine: Engine, reader: Reader) {
    this.#engine = engine;
    this.#reader = reader;
  }

  /**
   * Whether the user may create a record like those a query's `where` asks for, as far as it says
   * it.
   */
  mayCreateLike(entity: string, where: CheckedCondition): Promise<boolean> {
    return this.#may('create', entity, fixedValues(where));
  }

  /** Whether the user may run an action of an entity as a whole, likewise. */
  mayRunOn(entity: string, action: string, where?: CheckedCondition): Promise<boolean> {
    return this.#may({ action }, entity, where === undefined ? {} : fixedValues(where));
  }

  async #may(right: Right, entity: string, values: AnyWhere): Promise<boolean> {
    const { rights, planner } = this.#reader;
    const answer = rights?.answer(right, entity) ?? true;

    if (typeof answer !== 'object' || 'kind' in answer) {
      return this.#might(right, entity, values);
    }

    // Whether the user may change the record a new one will belong to; of one that is not said,
    // any.
    const target = targetOf(this.#fieldsOf(entity)[answer.as]) ?? '';
    const parent = await this.#reader.ask(target, values[answer.as], { may: planner.may('update', target) });

    return parent === undefined ? this.#might('update', target, {}) : parent.holds.may;
  }

  // Whether the user may do it with a record of these values, as far as they say it.
  async #might(right: Right, entity: string, values: AnyWhere): Promise<boolean> {
    for (const each of ['read', right] as const) {
      const answer = this.#reader.rights?.answer(each, entity) ?? true;
      // A record's own right to be read may be another one's: of that one nothing is said.
      const holds = typeof answer === 'boolean'
        ? answer
        : 'as' in answer
        ? each !== 'read'
        : await this.#mayBe(answer, entity, values);

      if (!holds) {
        return false;
      }
    }

    return true;
  }

  // Whether a new record with these values may fit a condition.
  async #mayBe(condition: CheckedCondition, entity: string, values: AnyWhere): Promise<boolean> {
    const fields = this.#fieldsOf(entity);
    const isKnown = (path: string) => {
      const [name] = partsOf(path);

      return typeof values[name] === 'string' && (name === path || targetOf(fields[name]) !== undefined);
    };

    const holds = () => {
      const stored = Object.entries(values)
        .filter(([, value]) => typeof value === 'string')
        .map(([name, value]) => [name, fields[name]?.kind === 'oneOf' ? { is: value } : value]);

      return new DraftRow(this.#reader.rows, Object.fromEntries(stored))
        .holds(this.#reader.planner.test(entity, condition, 'engine'));
    };

    switch (condition.kind) {
      case 'compare':
      case 'empty':
        // Its id is a new one. Else its own values, and those of the records it will name.
        return condition.path !== 'id' && (!isKnown(condition.path) || holds());

      case 'filter':
        return true;

      case 'exists':
        return ownPaths(condition, entity).some((path) => !isKnown(path)) || holds();

      // What is not known counts for both.
      case 'not':
        return ownPaths(condition.condition, entity).some((path) => !isKnown(path))
          || !(await this.#mayBe(condition.condition, entity, values));

      case 'and':
        return (await this.#each(condition.conditions, entity, values)).every(Boolean);

      case 'or':
        return (await this.#each(condition.conditions, entity, values)).some(Boolean);
    }
  }

  #each = (conditions: readonly CheckedCondition[], entity: string, values: AnyWhere) =>
    Promise.all(conditions.map((each) => this.#mayBe(each, entity, values)));

  #fieldsOf = (entity: string) => ownOf(this.#engine.domain.model.entities, entity)?.fields as Fields;
}

// The paths of the record itself a condition asks for, also those an `exists()` refers to.
const ownPaths = (condition: CheckedCondition, entity: string): readonly string[] =>
  [...conditionLeaves(condition, entity)].flatMap(({ path, isOther, with: operand }) => [
    ...(isOther ? [] : [path]),
    ...(operand?.kind === 'ref' && operand.ref === 'own' ? [operand.path] : []),
  ]);

// What every record a condition finds has: not what is asked within an `or` or a `not`.
function fixedValues(condition: CheckedCondition): AnyWhere {
  if (condition.kind === 'and') {
    return Object.assign({}, ...condition.conditions.map(fixedValues));
  }

  const values = condition.kind === 'compare' && condition.operator === 'equals' && condition.with.kind === 'values'
    ? condition.with.values
    : [];

  return condition.kind === 'compare' && values.length === 1 ? { [condition.path]: values[0] } : {};
}

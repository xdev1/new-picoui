import type { AnyWhere, Condition, Engine, Ref, RightsData } from '../api/index.js';
import { conditionOf, ownRef } from '../dsl/conditions.js';
import { targetOf } from '../reading/fields.js';
import { partsOf } from '../reading/paths.js';
import { everyOf, someOf } from './each.js';
import type { Evaluator, Viewer } from './evaluate.js';
import type { Row } from './rows.js';

export { UserRights };

type Change = 'create' | 'update' | 'remove';

type Right = 'read' | Change | { readonly action: string };

type Answers = Map<unknown, boolean | Condition>;

const nobody: RightsData = {};

/** What one user may see and do. */
class UserRights implements Viewer {
  readonly #engine: Engine;
  readonly #user: unknown;
  readonly #evaluator: Evaluator;
  // Each is asked once: it knows only the user.
  readonly #answers: Answers = new Map();
  /** What the engine notes the user by. */
  readonly userId: string | undefined;

  constructor(engine: Engine, user: unknown, evaluator: Evaluator, userId: string | undefined) {
    this.#engine = engine;
    this.#user = user;
    this.#evaluator = evaluator;
    this.userId = userId;
  }

  reads = (entity: string, row: Row): Promise<boolean> => this.may('read', entity, row);

  /**
   * What says whether the user reads a record of an entity: yes or no for all of them, or a
   * condition. `undefined`: the record it belongs to says it.
   */
  readsBy(entity: string): boolean | Condition | undefined {
    const { read, as } = this.#rightsOf(entity);

    return read === undefined && as !== undefined ? undefined : this.#answerOf(read);
  }

  sees(entity: string, row: Row, field: string): Promise<boolean> {
    return this.#holds(this.#rightsOf(entity).fields?.[field]?.read, entity, row);
  }

  async seesRelated(entity: string, row: Row, field: string): Promise<boolean> {
    return this.isOpen(entity, field) || this.reads(entity, row);
  }

  /** Whether everybody sees a field where another record names its record. */
  isOpen(entity: string, field: string): boolean {
    return field === 'id' || this.#rightsOf(entity).openFields?.includes(field) === true;
  }

  /** Whether the user may point to a record: one they read, or see by its open fields. */
  async mayName(entity: string, row: Row): Promise<boolean> {
    return (this.#rightsOf(entity).openFields ?? []).length > 0 || this.reads(entity, row);
  }

  /** Whether the user may do it with a record; what changes one is allowed only for one that may be read. */
  async may(right: Right, entity: string, row: Row): Promise<boolean> {
    return (right === 'read' || await this.#allows('read', entity, row)) && this.#allows(right, entity, row);
  }

  /** Whether the user may change a field, where the record itself may be changed. */
  async mayChange(entity: string, row: Row, field: string): Promise<boolean> {
    const rights = this.#rightsOf(entity).fields?.[field];
    const isRestricted = this.#evaluator.entity(entity).fields[field]?.restricted === true;

    return (!isRestricted || await this.sees(entity, row, field))
      && (rights?.write === undefined || this.#holds(rights.write, entity, row));
  }

  /**
   * Whether the user may create a record like those a query's `where` asks for, as far as it says
   * what they are like.
   */
  mayCreateLike(entity: string, where: unknown): Promise<boolean> {
    return this.mayCreate(entity, valuesIn(conditionOf(where)));
  }

  /** Whether the user may create a record with these values, as far as they say it. */
  async mayCreate(entity: string, where: AnyWhere): Promise<boolean> {
    const { as } = this.#rightsOf(entity);

    return as === undefined ? this.#might('create', entity, where) : this.#mayChangeParent(entity, as, where[as]);
  }

  /**
   * Whether the user may run an action of an entity as a whole; a condition is asked of the
   * records a query's `where` asks for, as far as it says what they are like.
   */
  async mayRunOn(entity: string, action: string, where: unknown = {}): Promise<boolean> {
    const { as, actions } = this.#rightsOf(entity);
    const values = valuesIn(conditionOf(where));

    return actions?.[action] !== undefined || as === undefined
      ? this.#might({ action }, entity, values)
      : this.#mayChangeParent(entity, as, values[as]);
  }

  // Whether the user may change the record a new one will belong to; of one that is not said, any.
  async #mayChangeParent(entity: string, as: string, id: unknown): Promise<boolean> {
    const target = targetOf(this.#evaluator.entity(entity).fields[as]) ?? '';
    const parent = await this.#evaluator.rows.get(target, id);

    return parent === undefined ? this.#might('update', target, {}) : this.may('update', target, parent);
  }

  // Whether the user may do it with a record of these values, as far as they say it.
  #might(right: Change | { readonly action: string }, entity: string, values: AnyWhere): Promise<boolean> {
    const rights = this.#rightsOf(entity);
    const row = { id: '', version: '', position: 0, values };
    const own = typeof right === 'object' ? rights.actions?.[right.action] : rights[right] ?? rights.write;

    return everyOf([rights.read, own], async (each) => {
      const answer = this.#answerOf(each);

      return typeof answer === 'boolean' ? answer : this.#mayBe(answer, entity, row);
    });
  }

  // Whether a new record with a row's values may fit a condition: what the values do not say
  // counts for it.
  async #mayBe(condition: Condition, entity: string, row: Row): Promise<boolean> {
    const { fields } = this.#evaluator.entity(entity);
    const isKnown = (path: string) => {
      const [name] = partsOf(path);

      return typeof row.values[name] === 'string' && (name === path || fields[name]?.target !== undefined);
    };

    switch (condition.kind) {
      case 'where':
        // Its id is a new one. Else its own values, and those of the records it will name.
        return !('id' in condition.where) && this.#evaluator.matches(
          entity,
          row,
          Object.fromEntries(Object.entries(condition.where).filter(([path]) => isKnown(path))),
        );

      case 'exists': {
        const own = Object.values(condition.where).filter((each): each is Ref => isOwn(each));

        return own.some(({ path = 'id' }) => !isKnown(path)) || this.#evaluator.holds(condition, { entity, row }, {});
      }

      // What is not known counts for both.
      case 'not':
        return namesIn(condition.condition).some((path) => !isKnown(path))
          || !(await this.#mayBe(condition.condition, entity, row));

      case 'and':
        return everyOf(condition.conditions, (each) => this.#mayBe(each, entity, row));

      case 'or':
        return someOf(condition.conditions, (each) => this.#mayBe(each, entity, row));
    }
  }

  async #allows(right: Right, entity: string, row: Row): Promise<boolean> {
    const rights = this.#rightsOf(entity);
    const own = typeof right === 'object'
      ? rights.actions?.[right.action]
      : right === 'read'
      ? rights.read
      : rights[right] ?? rights.write;

    if (own !== undefined || rights.as === undefined) {
      return this.#holds(own, entity, row);
    }

    // Whatever changes these is a change of the record they belong to.
    const target = targetOf(this.#evaluator.entity(entity).fields[rights.as]) ?? '';
    const parent = await this.#evaluator.rows.get(target, await this.#evaluator.valueOf(entity, row, rights.as));

    return parent !== undefined && this.may(right === 'read' ? 'read' : 'update', target, parent);
  }

  async #holds(answer: RightsData['read'], entity: string, row: Row): Promise<boolean> {
    const given = this.#answerOf(answer);

    return typeof given === 'boolean' ? given : this.#evaluator.holds(given, { entity, row }, {});
  }

  // What nobody says is forbidden.
  #answerOf(answer: RightsData['read']): boolean | Condition {
    return answer === undefined ? false : this.#answers.getOrInsertComputed(answer, () => {
      const given = answer({ user: this.#user, own: ownRef } as never);

      return typeof given === 'boolean' ? given : conditionOf(given);
    });
  }

  #rightsOf(entity: string): RightsData {
    return this.#engine.access.get(entity) ?? nobody;
  }
}

const isOwn = (value: unknown): value is Ref =>
  typeof value === 'object' && value !== null && 'ref' in value && value.ref === 'own';

// The fields of the record itself a condition asks for.
function namesIn(condition: Condition): readonly string[] {
  switch (condition.kind) {
    case 'where':
      return Object.keys(condition.where);

    case 'exists':
      return Object.values(condition.where).flatMap((each) => (isOwn(each) ? [each.path ?? 'id'] : []));

    case 'not':
      return namesIn(condition.condition);

    default:
      return condition.conditions.flatMap(namesIn);
  }
}

// What every record a condition finds has: not what is asked within an `or` or a `not`.
function valuesIn(condition: Condition): AnyWhere {
  switch (condition.kind) {
    case 'where':
      return condition.where;

    case 'and':
      return Object.assign({}, ...condition.conditions.map(valuesIn));

    default:
      return {};
  }
}

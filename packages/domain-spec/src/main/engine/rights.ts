import type { CheckedCondition, ConditionScope, Engine, RightsData } from '../api/index.js';
import { ownRef } from '../dsl/conditions.js';
import { checkCondition } from '../reading/check-condition.js';
import { ownOf } from '../reading/own.js';
import { ofEngine } from './data-error.js';

export type { Right };
export { UserRights };

type Change = 'create' | 'update' | 'remove';

type Right = 'read' | Change | { readonly action: string };

type AnyAnswer = NonNullable<RightsData['read']>;

const accessScope = { refs: ['own', 'today'], exists: true, filters: false } as const satisfies ConditionScope;

const nobody: RightsData = {};

/** What the access says of one user: each answer asked once, as it knows only the user. */
class UserRights {
  readonly #engine: Engine;
  readonly #user: unknown;
  // Per entity: one answer may be that of several.
  readonly #answers = new Map<string, Map<AnyAnswer, boolean | CheckedCondition>>();
  /** What the engine notes the user by. */
  readonly userId: string | undefined;

  constructor(engine: Engine, user: unknown, userId: string | undefined) {
    this.#engine = engine;
    this.#user = user;
    this.userId = userId;
  }

  /**
   * What says whether the user may do it with a record of an entity: yes or no for all of them, a
   * condition, or the record that the relation `as` names.
   */
  answer(right: Right, entity: string): boolean | CheckedCondition | { readonly as: string } {
    const rights = this.#rightsOf(entity);
    const own = typeof right === 'object'
      ? ownOf(rights.actions, right.action)
      : right === 'read'
      ? rights.read
      : rights[right] ?? rights.write;

    return own === undefined && rights.as !== undefined ? { as: rights.as } : this.#answerOf(own, entity);
  }

  /** What says whether the user may see a restricted field, or change a field, of a record. */
  fieldAnswer(entity: string, field: string, what: 'read' | 'write'): boolean | CheckedCondition {
    const answer = ownOf(this.#rightsOf(entity).fields, field)?.[what];

    // Whoever may change the record changes a field nobody says more of.
    return what === 'write' && answer === undefined ? true : this.#answerOf(answer, entity);
  }

  /** Whether everybody sees a field where another record names its record. */
  isOpen(entity: string, field: string): boolean {
    return field === 'id' || this.#rightsOf(entity).openFields?.includes(field) === true;
  }

  hasOpenFields(entity: string): boolean {
    return (this.#rightsOf(entity).openFields ?? []).length > 0;
  }

  // What nobody says is forbidden.
  #answerOf(answer: AnyAnswer | undefined, entity: string): boolean | CheckedCondition {
    return answer === undefined
      ? false
      : this.#answers.getOrInsertComputed(entity, () => new Map()).getOrInsertComputed(answer, () => {
        const given = answer({ user: this.#user, own: ownRef } as never);

        return typeof given === 'boolean'
          ? given
          : ofEngine(
            `the rights for "${entity}"`,
            () => checkCondition(this.#engine.domain, entity, given, accessScope),
          );
      });
  }

  #rightsOf(entity: string): RightsData {
    return this.#engine.access.get(entity) ?? nobody;
  }
}

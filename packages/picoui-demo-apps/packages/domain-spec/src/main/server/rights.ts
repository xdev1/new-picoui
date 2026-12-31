import type { AnyWhere, RightsData, Server } from '../api/index.js';
import { partsOf } from '../reading/paths.js';
import type { Evaluator, Viewer } from './evaluate.js';
import type { Row } from './tables.js';

export { UserRights };

type Right = 'read' | 'write' | { readonly action: string };

type Answers = Map<unknown, boolean | AnyWhere>;

const nobody: RightsData = {};

/** What one user may see and do. */
class UserRights implements Viewer {
  readonly #server: Server;
  readonly #user: unknown;
  readonly #evaluator: Evaluator;
  // Each is asked once: it knows only the user.
  readonly #answers: Answers = new Map();
  /** What the server notes the user by. */
  readonly userId: string | undefined;

  constructor(server: Server, user: unknown, evaluator: Evaluator, userId: string | undefined) {
    this.#server = server;
    this.#user = user;
    this.#evaluator = evaluator;
    this.userId = userId;
  }

  reads = (entity: string, row: Row): boolean => this.may('read', entity, row);

  sees(entity: string, row: Row, field: string): boolean {
    return this.#holds(this.#rightsOf(entity).fields?.[field]?.read, entity, row);
  }

  seesRelated(entity: string, row: Row, field: string): boolean {
    return this.reads(entity, row) || this.isOpen(entity, field);
  }

  /** Whether everybody sees a field where another record names its record. */
  isOpen(entity: string, field: string): boolean {
    return field === 'id' || this.#rightsOf(entity).openFields?.includes(field) === true;
  }

  /** Whether the user may point to a record: one they read, or see by its open fields. */
  mayName(entity: string, row: Row): boolean {
    return this.reads(entity, row) || (this.#rightsOf(entity).openFields ?? []).length > 0;
  }

  /** Whether the user may do it with a record; what changes one is allowed only for one that may be read. */
  may(right: Right, entity: string, row: Row): boolean {
    return (right === 'read' || this.#allows('read', entity, row)) && this.#allows(right, entity, row);
  }

  /** Whether the user may change a field, where the record itself may be changed. */
  mayChange(entity: string, row: Row, field: string): boolean {
    const rights = this.#rightsOf(entity).fields?.[field];
    const isRestricted = this.#evaluator.entity(entity).fields[field]?.restricted === true;

    return (!isRestricted || this.sees(entity, row, field))
      && (rights?.write === undefined || this.#holds(rights.write, entity, row));
  }

  /** Whether the user may create a record for which these conditions hold, as far as they say it. */
  mayCreate(entity: string, where: AnyWhere): boolean {
    const { as, read, write } = this.#rightsOf(entity);

    if (as !== undefined) {
      const { target = '' } = this.#evaluator.entity(entity).fields[as] ?? {};
      const parent = this.#evaluator.tables.get(target, where[as]);

      return parent === undefined ? this.mayCreate(target, {}) : this.may('write', target, parent);
    }

    return [read, write].every((each) => {
      const answer = this.#answerOf(each);

      if (typeof answer === 'boolean') {
        return answer;
      }

      // Its id is a new one.
      if ('id' in answer) {
        return false;
      }

      // Its own values, and those of the records it will name.
      const { fields } = this.#evaluator.entity(entity);
      const known = Object.entries(answer).filter(([path]) => {
        const [name] = partsOf(path);

        return typeof where[name] === 'string' && (name === path || fields[name]?.target !== undefined);
      });
      const row = { id: '', version: '', position: 0, values: where };

      return this.#evaluator.matches(entity, row, Object.fromEntries(known));
    });
  }

  #allows(right: Right, entity: string, row: Row): boolean {
    const { as, read, write, actions } = this.#rightsOf(entity);
    const own = typeof right === 'object' ? actions?.[right.action] : right === 'read' ? read : write;

    if (own !== undefined || as === undefined) {
      return this.#holds(own, entity, row);
    }

    const { target = '' } = this.#evaluator.entity(entity).fields[as] ?? {};
    const parent = this.#evaluator.tables.get(target, this.#evaluator.valueOf(entity, row, as));

    return parent !== undefined && this.may(right === 'read' ? 'read' : 'write', target, parent);
  }

  #holds(answer: RightsData['read'], entity: string, row: Row): boolean {
    const given = this.#answerOf(answer);

    return typeof given === 'boolean' ? given : this.#evaluator.matches(entity, row, given);
  }

  // What nobody says is forbidden.
  #answerOf(answer: RightsData['read']): boolean | AnyWhere {
    return answer === undefined
      ? false
      : this.#answers.getOrInsertComputed(answer, () => answer({ user: this.#user } as never) as boolean | AnyWhere);
  }

  #rightsOf(entity: string): RightsData {
    return this.#server.access.get(entity) ?? nobody;
  }
}

import type {
  AnyQuery,
  CheckedCondition,
  CheckedInclude,
  CheckedOperand,
  CheckedQuery,
  CheckedSortKey,
  ConditionScope,
  DomainData,
  FieldData,
  Fields,
} from '../api/index.js';
import { conditionOf } from '../dsl/conditions.js';
import { isPlain } from './compare.js';
import { isMany, targetOf } from './fields.js';
import { ownOf } from './own.js';
import { fieldAt, idField, isQueryable, orderOf } from './paths.js';

export type { ConditionLeaf, OperandReader, QueryErrorCode };
export {
  checkCondition,
  checkQuery,
  conditionLeaves,
  conditionOperators,
  isTextField,
  QueryError,
  queryScope,
  readOperand,
  wordsOf,
};

type QueryErrorCode =
  | 'path'
  | 'operator'
  | 'value'
  | 'reference'
  | 'exists'
  | 'search'
  | 'sort'
  | 'page'
  | 'include'
  | 'entity'
  | 'action'
  /** A place is asked of records that have none. */
  | 'order'
  /** Only over the wire: what was sent is no request at all. */
  | 'shape';

/** What was asked is nothing the domain knows: the mistake of who wrote it, not of a user. */
class QueryError extends Error {
  readonly code: QueryErrorCode;
  /** Where it is wrong: `where.start`, `sort`, `include.board`, `changes.titel`. */
  readonly at: string;

  constructor(code: QueryErrorCode, at: string, message: string) {
    super(message);
    this.name = 'QueryError';
    this.code = code;
    this.at = at;
  }
}

/** Reads a value that was written as one of the field: a record's as it is, JSON by the wire. */
type OperandReader = (field: FieldData, written: unknown, at: string) => unknown;

type Described = Pick<DomainData, 'model' | 'formulas' | 'filters'>;

type WrittenRef = { readonly ref: string; readonly path?: string };

const conditionOperators = ['empty', 'in', 'not', 'contains', 'min', 'max'] as const;

/** What a query's `where` may use: a user's, and one of the engine's own code. */
const queryScope = { refs: ['today'], exists: false, filters: true } as const satisfies ConditionScope;

const textKinds: readonly string[] = ['text', 'longText', 'email', 'url'];
const datedKinds: readonly string[] = ['date', 'dateTime', 'instant'];
const orderedKinds: readonly string[] = ['number', 'time', ...datedKinds];
const wholeKinds: readonly string[] = ['group', 'file', 'list'];

const isRef = (value: unknown): value is WrittenRef => isPlain(value) && typeof value['ref'] === 'string';

/** Whether a part of a text is asked of a field; an id is a key, not a text. */
const isTextField = (field: FieldData): boolean => textKinds.includes(field.kind) && field !== idField;

const temporalOf = (field: FieldData) => {
  switch (field.kind) {
    case 'date':
      return Temporal.PlainDate;

    case 'time':
      return Temporal.PlainTime;

    case 'instant':
      return Temporal.Instant;

    case 'dateTime':
      return field.zone ? Temporal.ZonedDateTime : Temporal.PlainDateTime;

    default:
      return undefined;
  }
};

function isValueOf(field: FieldData, value: unknown): boolean {
  switch (field.kind) {
    case 'number':
      return typeof value === 'number' && Number.isFinite(value);

    case 'boolean':
      return typeof value === 'boolean';

    case 'choice':
      return field.values.includes(value as string);

    case 'oneOf':
      return typeof value === 'string' && Object.hasOwn(field.states, value);

    case 'belongsTo':
      return typeof value === 'string';

    default: {
      const type = temporalOf(field);

      return type === undefined ? isTextKind(field) && typeof value === 'string' : value instanceof type;
    }
  }
}

const isTextKind = ({ kind }: FieldData) => textKinds.includes(kind);

/** A value of a record as it is; one of another kind than the field's throws. */
const readOperand: OperandReader = (field, written, at) => {
  if (written === undefined) {
    throw new QueryError('value', at, `The condition on "${at}" is undefined. An empty field is \`{ empty: true }\`.`);
  }

  if (!isValueOf(field, written)) {
    throw new QueryError(
      'value',
      at,
      `The condition on "${at}": this is no value of a field of the kind ${field.kind}.`,
    );
  }

  return written;
};

const workedOut = (entity: string, path: string) =>
  `"${entity}.${path}" is worked out by a function, which no database can do.`;

/** Reads one written condition: the only place that knows the short forms. */
class ConditionReader {
  readonly #domain: Described;
  // The entity `own` reads: the one whose records are asked for, also within an `exists()`.
  readonly #own: string;
  readonly #scope: ConditionScope;
  readonly #read: OperandReader;

  constructor(domain: Described, own: string, scope: ConditionScope, read: OperandReader) {
    this.#domain = domain;
    this.#own = own;
    this.#scope = scope;
    this.#read = read;
  }

  check(entity: string, written: unknown): CheckedCondition {
    if (typeof written !== 'object' || written === null) {
      throw new QueryError(
        'value',
        'where',
        'A condition is an object of fields, or what `and()`, `or()`, `not()` or `exists()` gave.',
      );
    }

    const condition = conditionOf(written);

    switch (condition.kind) {
      case 'where':
        return allOf(Object.entries(condition.where).map(([name, asked]) => this.#asked(entity, name, asked)));

      case 'exists':
        if (!this.#scope.exists) {
          throw new QueryError(
            'exists',
            'where',
            'A query asks for other records by a filter of the entity, not by `exists()`.',
          );
        }

        if (!Object.hasOwn(this.#domain.model.entities, condition.entity)) {
          throw new QueryError('exists', 'where', `The entity "${condition.entity}" is not in the model.`);
        }

        return { kind: 'exists', entity: condition.entity, where: this.check(condition.entity, condition.where) };

      case 'not':
        return { kind: 'not', condition: this.check(entity, condition.condition) };

      default:
        return { kind: condition.kind, conditions: condition.conditions.map((each) => this.check(entity, each)) };
    }
  }

  // What is asked of one name: a field's path, or a filter.
  #asked(entity: string, name: string, asked: unknown): CheckedCondition {
    const at = `where.${name}`;
    const filters = ownOf(this.#domain.filters, entity);
    const filter = this.#scope.filters ? ownOf(filters, name) : undefined;

    if (filter !== undefined) {
      const { ok, value } = filter.type.parse(asked) as { ok: boolean; value?: unknown };

      if (!ok) {
        throw new QueryError('value', at, `This is no value of the filter "${name}".`);
      }

      return { kind: 'filter', name, given: value };
    }

    const field = askedField(this.#domain, entity, name, at);

    if (!isPlain(asked) || isRef(asked)) {
      onlyEmpty(field, at);

      return { kind: 'compare', path: name, operator: 'equals', with: this.#operand(field, asked, at) };
    }

    return this.#operators(field, name, asked, at);
  }

  #operators(field: FieldData, path: string, asked: Readonly<Record<string, unknown>>, at: string): CheckedCondition {
    const names = Object.keys(asked);
    const unknown = names.find((name) => !(conditionOperators as readonly string[]).includes(name));

    if (unknown !== undefined) {
      throw new QueryError('operator', at, `There is no condition "${unknown}".`);
    }

    if (names.length !== 1 && !(names.length === 2 && names.every((name) => name === 'min' || name === 'max'))) {
      throw new QueryError('operator', at, `A condition asks one thing at a time, not "${names.join('" and "')}".`);
    }

    if (names[0] !== 'empty') {
      onlyEmpty(field, at);
    }

    return allOf(names.map((name) => this.#operator(field, path, name as Operator, asked[name], at)));
  }

  #operator(field: FieldData, path: string, name: Operator, given: unknown, at: string): CheckedCondition {
    const refuse = (what: string): never => {
      throw new QueryError('operator', at, `The condition on "${path}": \`${name}\` asks ${what}.`);
    };

    if (isRef(given) && (given.ref !== 'today' || name === 'in' || name === 'contains' || name === 'empty')) {
      throw new QueryError(
        'reference',
        at,
        `The condition on "${path}": a reference is all that is asked of a field, but \`today\`.`,
      );
    }

    switch (name) {
      case 'empty': {
        if (typeof given !== 'boolean') {
          throw new QueryError('value', at, `The condition on "${path}": \`empty\` is true or false.`);
        }

        const empty: CheckedCondition = { kind: 'empty', path };

        return given ? empty : { kind: 'not', condition: empty };
      }

      case 'in':
        if (!Array.isArray(given)) {
          throw new QueryError('value', at, `The condition on "${path}": \`in\` has a list of values.`);
        }

        return {
          kind: 'compare',
          path,
          operator: 'equals',
          with: { kind: 'values', values: given.map((each) => this.#read(field, each, at)) },
        };

      case 'not':
        return {
          kind: 'not',
          condition: { kind: 'compare', path, operator: 'equals', with: this.#operand(field, given, at) },
        };

      case 'contains':
        if (!isTextField(field)) {
          refuse('a text');
        }

        return { kind: 'compare', path, operator: 'contains', with: this.#operand(field, given, at) };

      case 'min':
      case 'max':
        if (isMany(field) || !orderedKinds.includes(field.kind)) {
          refuse('one number, day or time');
        }

        return {
          kind: 'compare',
          path,
          operator: name === 'min' ? 'atLeast' : 'atMost',
          with: this.#operand(field, given, at),
        };
    }
  }

  #operand(field: FieldData, given: unknown, at: string): CheckedOperand {
    return isRef(given)
      ? this.#reference(field, given, at)
      : { kind: 'values', values: [this.#read(field, given, at)] };
  }

  #reference(field: FieldData, { ref, path = 'id' }: WrittenRef, at: string): CheckedOperand {
    const refuse = (message: string): never => {
      throw new QueryError('reference', at, `The condition on "${at}": ${message}`);
    };

    if (!(this.#scope.refs as readonly string[]).includes(ref)) {
      refuse(`there is no \`${ref}\` here.`);
    }

    if (ref === 'given') {
      return { kind: 'given' };
    }

    if (ref === 'today') {
      return datedKinds.includes(field.kind)
        ? { kind: 'today' }
        : refuse('only a day or a time is compared with `today`.');
    }

    const entity = ref === 'own' ? this.#own : this.#scope.from ?? '';

    try {
      if (wholeKinds.includes(askedField(this.#domain, entity, path, at).kind)) {
        refuse(`"${entity}.${path}" is no single value.`);
      }
    } catch (error) {
      refuse((error as Error).message);
    }

    return { kind: 'ref', ref: ref as 'own' | 'from', path };
  }
}

type Operator = typeof conditionOperators[number];

const allOf = (all: readonly CheckedCondition[]): CheckedCondition =>
  all.length === 1 && all[0] !== undefined ? all[0] : { kind: 'and', conditions: all };

function onlyEmpty(field: FieldData, at: string): void {
  if (wholeKinds.includes(field.kind)) {
    throw new QueryError(
      'operator',
      at,
      `The condition on "${at}": a ${field.kind} is only asked whether it is empty.`,
    );
  }
}

// The field a condition or a sort asks at a path.
function askedField(domain: Described, entity: string, path: string, at: string): FieldData {
  const refuse = (message: string): never => {
    throw new QueryError('path', at, message);
  };

  const parts = path.split('.');
  let field: FieldData | undefined;

  try {
    field = fieldAt(domain.model, entity, path);
  } catch (error) {
    return refuse((error as Error).message);
  }

  for (const index of parts.keys()) {
    if (index > 0 && fieldAt(domain.model, entity, parts.slice(0, index).join('.')).kind === 'list') {
      refuse(`"${entity}.${path}" is within a list's parts: nothing is asked of them.`);
    }
  }

  if (!isQueryable(domain, entity, path)) {
    refuse(workedOut(entity, path));
  }

  return field.kind === 'password' ? refuse(`"${entity}.${path}" is a password: nothing is asked of it.`) : field;
}

/**
 * A written condition, checked: each path, each operator, each value and each reference is one of
 * the entity's and of the scope's. Throws a `QueryError` else.
 */
function checkCondition(
  domain: Described,
  entity: string,
  written: unknown,
  scope: ConditionScope,
  read: OperandReader = readOperand,
): CheckedCondition {
  return new ConditionReader(domain, entity, scope, read).check(entity, written);
}

/** The words of a typed text. */
const wordsOf = (text: string): readonly string[] => text.split(/\s+/).filter(Boolean);

/** A written query, checked, with all that it leaves out. */
function checkQuery(domain: DomainData, entity: string, query: AnyQuery, read?: OperandReader): CheckedQuery {
  const { where = {}, search = '', sort, page, include = {} } = query;
  const words = wordsOf(search);

  if (words.length > 0 && ownOf(domain.search, entity) === undefined) {
    throw new QueryError('search', 'search', `"${entity}" has no \`search\`: nothing says where a text is looked for.`);
  }

  const isCount = (value: number, least: number) => Number.isInteger(value) && value >= least;

  if (page !== undefined && !(isCount(page.offset, 0) && isCount(page.limit, 1))) {
    throw new QueryError('page', 'page', 'A page has an `offset` of at least 0 and a `limit` of at least 1.');
  }

  const order = orderOf(sort);

  return {
    entity,
    where: checkCondition(domain, entity, where, queryScope, read),
    search: words,
    sort: (order.length === 0 ? orderOf(ownOf(domain.model.entities, entity)?.sort) : order)
      .map(([path, direction]) => checkSortKey(domain, entity, path, direction)),
    ...(page === undefined ? {} : { page: { offset: page.offset, limit: page.limit } }),
    include: checkInclude(domain, entity, include),
  };
}

function checkSortKey(domain: DomainData, entity: string, path: string, direction: 'asc' | 'desc'): CheckedSortKey {
  const { kind } = askedField(domain, entity, path, 'sort');

  if (wholeKinds.includes(kind)) {
    throw new QueryError('sort', 'sort', `"${entity}.${path}" is a ${kind}: nothing is sorted by it.`);
  }

  if (direction !== 'asc' && direction !== 'desc') {
    throw new QueryError('sort', 'sort', `"${entity}.${path}": a direction is \`asc\` or \`desc\`.`);
  }

  return { path, direction };
}

function checkInclude(
  { model }: DomainData,
  entity: string,
  include: NonNullable<AnyQuery['include']>,
): CheckedInclude {
  const fields = ownOf(model.entities, entity)?.fields as Fields | undefined ?? {};

  return Object.fromEntries(
    Object.entries(include).map(([name, shown = []]) => {
      const target = targetOf(ownOf(fields, name));
      const at = `include.${name}`;

      if (target === undefined) {
        throw new QueryError('include', at, `"${entity}.${name}" is no relation: nothing of it is included.`);
      }

      const others = ownOf(model.entities, target)?.fields ?? {};
      const unknown = shown.find((each) => each !== 'id' && !Object.hasOwn(others, each));

      if (unknown !== undefined) {
        throw new QueryError('include', at, `The entity "${target}" has no field "${unknown}".`);
      }

      return [name, shown];
    }),
  );
}

/** One question of a condition: what is asked of a path of an entity. */
type ConditionLeaf = {
  readonly entity: string;
  readonly path: string;
  /** What it is compared with; none: whether it is empty. */
  readonly with?: CheckedOperand;
  /** Whether it is asked of other records, within an `exists()`. */
  readonly isOther: boolean;
};

/** All that a condition itself asks for, of the entity's own records and of others. */
function* conditionLeaves(condition: CheckedCondition, entity: string, isOther = false): Generator<ConditionLeaf> {
  switch (condition.kind) {
    case 'compare':
      yield { entity, path: condition.path, with: condition.with, isOther };
      break;

    case 'empty':
      yield { entity, path: condition.path, isOther };
      break;

    case 'exists':
      yield* conditionLeaves(condition.where, condition.entity, true);
      break;

    case 'not':
      yield* conditionLeaves(condition.condition, entity, isOther);
      break;

    case 'and':
    case 'or':
      for (const each of condition.conditions) {
        yield* conditionLeaves(each, entity, isOther);
      }
  }
}

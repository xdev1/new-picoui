import type {
  CheckedCondition,
  CheckedOperand,
  CheckedQuery,
  CheckedSortKey,
  DomainData,
  DomainFormula,
  Engine,
  FieldData,
  Fields,
  StoreOperand,
  StoreOperator,
  StoreQuery,
  StoreSortKey,
  StoreTest,
  StoreType,
  StoreValue,
} from '../api/index.js';
import { isMany as hasMany, singleOf, targetOf } from '../reading/fields.js';
import { valueToJson } from '../reading/json.js';
import { ownOf } from '../reading/own.js';
import { fieldAt, isQueryable, orderOf, partsOf } from '../reading/paths.js';
import { isMany } from './reference.js';
import type { Right, UserRights } from './rights.js';
import type { Answer } from './tests.js';
import { all, compare, constant, id, never, not, testOf } from './tests.js';

export type { Moment, Reading, Refs };
export { Planner };

/** When a request or a change is made: the one day and time of all that is done in it. */
type Moment = { readonly now: Temporal.Instant; readonly today: Temporal.PlainDate; readonly timeZone: string };

/**
 * Who reads a value.
 *
 * - `engine`: a formula, an answer of the access, a rule, a handler. All records, every field.
 * - `described`: a named filter, a choice's condition, an action's `when`. All records, a
 *   restricted field as the user sees it.
 * - `asked`: a user's query, and what they get of a record. The records they read, a restricted
 *   field as they see it.
 */
type Reading = 'engine' | 'described' | 'asked';

/** What a condition's references stand for. */
type Refs = {
  /** A filter's value. */
  readonly given?: unknown;
  /** What is at the paths of the record that is edited, each as a list of JSON values. */
  readonly from?: ReadonlyMap<string, readonly unknown[]>;
  /** A record that does not count: it is edited, and nothing against its own choices. */
  readonly without?: { readonly entity: string; readonly id: string };
};

type OtherRecords = Exclude<DomainFormula, { kind: 'derived' | 'provided' | 'through' }>;

// The record a condition is asked for, and how many rows further in its part is.
type Around = { readonly entity: string; readonly depth: number };

/** Makes the store's queries of one request: of what the domain says, as who asks may see it. */
class Planner {
  readonly #domain: DomainData;
  readonly #moment: Moment;
  readonly #rights: UserRights | undefined;
  readonly #answers = new Map<string, Answer>();

  /** Without `rights`: the engine's own code, which sees everything. */
  constructor({ domain }: Pick<Engine, 'domain'>, moment: Moment, rights?: UserRights) {
    this.#domain = domain;
    this.#moment = moment;
    this.#rights = rights;
  }

  /** A checked condition as a store's test, asked for a row of the entity. */
  test(entity: string, condition: CheckedCondition, reading: Reading, refs: Refs = {}): StoreTest {
    return this.#test(entity, condition, reading, refs, { entity, depth: 0 });
  }

  /** What is at a path of the entity's rows. */
  value(entity: string, path: string, reading: Reading, refs: Refs = {}): StoreValue {
    const [name, rest] = partsOf(path);

    if (name === 'id') {
      return id;
    }

    const field = fieldAt(this.#domain.model, entity, name);
    const own = this.#ownValue(entity, name, rest, field, refs);
    const target = targetOf(field);
    const value = rest === '' || target === undefined ? own : this.#related(own, target, rest, reading, refs);
    const sees = field.restricted && reading !== 'engine' ? this.sees(entity, name) : true;

    return sees === true ? value : { kind: 'guarded', where: testOf(sees), value };
  }

  /** A list: the query's `where`, search and sort, the user's read right, the page, the total. */
  list(query: CheckedQuery): StoreQuery {
    const { entity, where, search, sort, page } = query;
    const found = all([this.test(entity, where, 'asked'), this.search(entity, search), this.may('read', entity)]);

    return {
      entity,
      ...(found === true ? {} : { where: testOf(found) }),
      sort: this.sort(entity, sort, 'asked'),
      ...(page === undefined ? {} : { page }),
      select: this.selection(entity),
      total: true,
    };
  }

  /** Each word of a text in one of the paths: the entity's search fields. */
  search(entity: string, words: readonly string[], paths = ownOf(this.#domain.search, entity) ?? []): Answer {
    const values = words.length === 0 ? [] : paths.map((path) => this.value(entity, path, 'asked'));

    return all(
      words.map((word) => ({ kind: 'or', tests: values.map((each) => compare(each, 'contains', constant([word]))) })),
    );
  }

  sort(entity: string, keys: readonly CheckedSortKey[], reading: Reading, refs: Refs = {}): readonly StoreSortKey[] {
    return keys.map(({ path, direction }) => ({ value: this.value(entity, path, reading, refs), direction }));
  }

  /**
   * What a record needs beside its row: the values a store works out (`value:<field>`), what the
   * user sees of it (`sees:<field>`) and what they can (`can:<right>`, `locked:<field>`). What is
   * the same for every record is not among them.
   */
  selection(entity: string): NonNullable<StoreQuery['select']> {
    const fields = Object.keys(this.#fieldsOf(entity));
    const answers: readonly (readonly [string, Answer])[] = this.#rights === undefined ? [] : [
      ...this.rightsOf(entity).map((name) => [`can:${name}`, this.can(entity, name)] as const),
      ...fields.map((name) => [`locked:${name}`, this.locked(entity, name)] as const),
    ];

    return { ...this.seen(entity, fields), ...testsOf(answers) };
  }

  /** Of a selection, what some fields of a record need. */
  seen(entity: string, names: readonly string[]): NonNullable<StoreQuery['select']> {
    const fields = Object.entries(this.#fieldsOf(entity)).filter(([name]) => names.includes(name));
    const values = fields
      .filter(([name, { computed }]) => computed && isQueryable(this.#domain, entity, name))
      .map(([name, field]) => {
        const value = this.value(entity, name, 'engine');

        return [`value:${name}`, field.kind === 'oneOf' ? wholeState(value) : value] as const;
      });
    const answers = fields
      .filter(([, { restricted }]) => restricted)
      .map(([name]) => [`sees:${name}`, this.sees(entity, name)] as const);

    return { ...Object.fromEntries(values), ...testsOf(answers) };
  }

  /** What a user can do with a record, by its names in `can`. */
  rightsOf(entity: string): readonly string[] {
    const actions = Object.values(ownOf(this.#domain.actions, entity) ?? {}).filter(({ on }) => on === 'record');

    return [...actions.map(({ name }) => name), 'update', 'remove'];
  }

  /**
   * Whether the user can do it with a row: `update`, `remove`, or an action, where it is possible.
   */
  can(entity: string, name: string): Answer {
    return this.#once(`can ${entity} ${name}`, () =>
      name === 'update' || name === 'remove'
        ? this.may(name, entity)
        : all([this.may({ action: name }, entity), this.possible(entity, name)]));
  }

  /** Whether the user may not change a field of a row, also where they see it. */
  locked(entity: string, field: string): Answer {
    return this.#once(`locked ${entity} ${field}`, () => {
      const answer = this.#rights?.fieldAnswer(entity, field, 'write') ?? true;

      return not(typeof answer === 'boolean' ? answer : this.test(entity, answer, 'engine'));
    });
  }

  /** Whether the user may change a field of a row, where the row itself may be changed. */
  mayChange(entity: string, field: string): Answer {
    const { restricted = false } = this.#fieldsOf(entity)[field] ?? {};

    return all([!restricted || this.sees(entity, field), not(this.locked(entity, field))]);
  }

  /** Whether the user may point to a row: one they read, or see by its open fields. */
  mayName(entity: string): Answer {
    return this.#rights === undefined || this.#rights.hasOpenFields(entity) || this.may('read', entity);
  }

  /** Whether the user may do it with a row; what changes one needs the right to read it, too. */
  may(right: Right, entity: string): Answer {
    const own = this.#once(`${JSON.stringify(right)} ${entity}`, () => this.#allows(right, entity));

    return right === 'read' ? own : all([this.may('read', entity), own]);
  }

  /** Whether an action is possible with a row as it is, by its `when`. */
  possible(entity: string, action: string): Answer {
    const { when } = ownOf(ownOf(this.#domain.actions, entity), action) ?? {};

    return when === undefined || this.test(entity, when, 'described');
  }

  /** Whether the user sees a restricted field of a row. */
  sees(entity: string, field: string): Answer {
    return this.#once(`sees ${entity} ${field}`, () => {
      const answer = this.#rights?.fieldAnswer(entity, field, 'read') ?? true;

      return typeof answer === 'boolean' ? answer : this.test(entity, answer, 'engine');
    });
  }

  /**
   * Whether the user sees a field of a row that another one names: a read row's, or an open one.
   */
  seesRelated(entity: string, field: string): Answer {
    return this.#rights === undefined || this.#rights.isOpen(entity, field) || this.may('read', entity);
  }

  // An answer is the same for the whole request.
  #once = (key: string, make: () => Answer): Answer => this.#answers.getOrInsertComputed(key, make);

  #fieldsOf = (entity: string): Fields => ownOf(this.#domain.model.entities, entity)?.fields as Fields;

  #allows(right: Right, entity: string): Answer {
    const answer = this.#rights?.answer(right, entity) ?? true;

    if (typeof answer === 'boolean') {
      return answer;
    }

    if ('kind' in answer) {
      return this.test(entity, answer, 'engine');
    }

    // Whatever changes these is a change of the record they belong to.
    const target = targetOf(fieldAt(this.#domain.model, entity, answer.as)) ?? '';
    const parent = this.may(right === 'read' ? 'read' : 'update', target);

    return parent !== false && {
      kind: 'exists',
      entity: target,
      where: testOf(
        all([
          compare(id, 'equals', { kind: 'outer', up: 1, value: this.value(entity, answer.as, 'engine') }),
          parent,
        ]),
      ),
    };
  }

  // A field without what is asked of the record it names, and without its guard.
  #ownValue(entity: string, name: string, rest: string, field: FieldData, refs: Refs): StoreValue {
    if (!field.computed) {
      const isWithin = rest !== '' && targetOf(field) === undefined;

      return storedValue(
        isWithin ? [name, rest] : [name],
        isWithin ? fieldAt(this.#domain.model, entity, `${name}.${rest}`) : field,
      );
    }

    const formula = ownOf(ownOf(this.#domain.formulas, entity), name);

    if (formula === undefined || formula.kind === 'derived' || formula.kind === 'provided') {
      throw new Error(`"${entity}.${name}" is worked out by a function, which no store can do.`);
    }

    return formula.kind === 'through'
      ? this.value(entity, formula.path, 'engine', refs)
      : this.#ofOthers(formula, refs);
  }

  #ofOthers(formula: OtherRecords, refs: Refs): StoreValue {
    const { kind, entity, by, where } = formula;
    const order = orderOf(ownOf(this.#domain.model.entities, entity)?.sort).map(([path, direction]) => ({
      path,
      direction,
    }));

    return {
      kind: 'others',
      entity,
      where: testOf(
        all([
          compare(this.value(entity, by, 'engine', refs), 'equals', { kind: 'outer', up: 1, value: id }),
          where === undefined || this.test(entity, where, 'engine', refs),
          this.#counts(entity, refs),
        ]),
      ),
      take: kind,
      ...('of' in formula ? { of: this.value(entity, formula.of, 'engine', refs) } : {}),
      ...(kind === 'first' || kind === 'collect' ? { sort: this.sort(entity, order, 'engine', refs) } : {}),
    };
  }

  #related(by: StoreValue, entity: string, rest: string, reading: Reading, refs: Refs): StoreValue {
    const reads = reading !== 'asked' || this.seesRelated(entity, partsOf(rest)[0]);

    return {
      kind: 'related',
      by,
      entity,
      value: this.value(entity, rest, reading, refs),
      ...(reads === true ? {} : { where: testOf(reads) }),
    };
  }

  // Whether a row counts: not the one that is edited.
  #counts = (entity: string, { without }: Refs): Answer =>
    without?.entity !== entity || { kind: 'not', test: compare(id, 'equals', constant([without.id])) };

  #test(entity: string, condition: CheckedCondition, reading: Reading, refs: Refs, around: Around): StoreTest {
    switch (condition.kind) {
      case 'compare': {
        const value = this.value(entity, condition.path, reading, refs);
        const field = fieldAt(this.#domain.model, entity, condition.path);

        return condition.with.kind === 'today'
          ? this.#today(value, field, condition.operator)
          : compare(value, condition.operator, this.#operand(condition.with, field, reading, refs, around));
      }

      case 'empty':
        return { kind: 'empty', value: this.value(entity, condition.path, reading, refs) };

      case 'filter': {
        const filter = ownOf(ownOf(this.#domain.filters, entity), condition.name);

        return filter === undefined
          ? never
          : this.test(entity, filter.condition, 'described', { ...refs, given: condition.given });
      }

      case 'exists': {
        const { entity: other, where } = condition;
        const inner = this.#test(other, where, reading, refs, { ...around, depth: around.depth + 1 });

        return { kind: 'exists', entity: other, where: testOf(all([inner, this.#counts(other, refs)])) };
      }

      case 'not':
        return { kind: 'not', test: this.#test(entity, condition.condition, reading, refs, around) };

      default:
        return {
          kind: condition.kind,
          tests: condition.conditions.map((each) => this.#test(entity, each, reading, refs, around)),
        };
    }
  }

  #operand(
    operand: Exclude<CheckedOperand, { kind: 'today' }>,
    field: FieldData,
    reading: Reading,
    refs: Refs,
    { entity, depth }: Around,
  ): StoreOperand {
    switch (operand.kind) {
      case 'values':
        return constant(operand.values.map((each) => toStored(field, each)));

      case 'given':
        return constant([refs.given].flat().map((each) => toStored(field, each)));

      case 'ref':
        return operand.ref === 'own'
          ? { kind: 'outer', up: depth, value: this.value(entity, operand.path, reading, refs) }
          : constant(refs.from?.get(operand.path) ?? []);
    }
  }

  // A time is asked by the day it is of: from the day's start until the next one's.
  #today(value: StoreValue, field: FieldData, operator: StoreOperator): StoreTest {
    const { today, timeZone } = this.#moment;

    if (field.kind === 'date') {
      return compare(value, operator, constant([String(today)]));
    }

    const [start, next] = [today, today.add({ days: 1 })].map((day) => {
      const zoned = day.toZonedDateTime(timeZone);

      return constant([
        String(
          field.kind === 'instant'
            ? zoned.toInstant()
            : field.kind === 'dateTime' && field.zone
            ? zoned
            : day.toPlainDateTime(),
        ),
      ]);
    }) as [StoreOperand, StoreOperand];

    if (operator === 'atLeast') {
      return compare(value, 'atLeast', start);
    }

    if (operator === 'atMost') {
      return compare(value, 'under', next);
    }

    const within = (each: StoreValue): StoreTest => ({
      kind: 'and',
      tests: [compare(each, 'atLeast', start), compare(each, 'under', next)],
    });

    // Of several values, one of them is of that day.
    return isMany(value) ? { kind: 'not', test: { kind: 'empty', value: only(value, within) } } : within(value);
  }
}

// Of a value's single ones, those a test holds for.
function only(value: StoreValue, test: (each: StoreValue) => StoreTest): StoreValue {
  return innermost(value, (each) => ({ kind: 'guarded', where: test(each), value: each }));
}

// A state as it is stored, not by its name. The smallest one is the first by its name's place.
const wholeState = (value: StoreValue): StoreValue =>
  innermost(value, (each) => {
    if (each.kind === 'field') {
      return { ...each, path: each.path.slice(0, -1), type: 'json' };
    }

    if (each.kind !== 'others' || each.of === undefined) {
      return each;
    }

    const { of, take } = each;

    return {
      ...each,
      of: wholeState(of),
      ...(take === 'min' || take === 'max'
        ? { take: 'first', sort: [{ value: of, direction: take === 'min' ? 'asc' : 'desc' }] }
        : {}),
    };
  });

// A value with another one in the place of what it reads last.
function innermost(value: StoreValue, change: (each: StoreValue) => StoreValue): StoreValue {
  switch (value.kind) {
    case 'related':
    case 'guarded':
      return { ...value, value: innermost(value.value, change) };

    case 'others':
      return value.take === 'collect' && value.of !== undefined
        ? { ...value, of: innermost(value.of, change) }
        : change(value);

    default:
      return change(value);
  }
}

const testsOf = (answers: readonly (readonly [string, Answer])[]): Readonly<Record<string, StoreTest>> =>
  Object.fromEntries(answers.flatMap(([name, answer]) => (typeof answer === 'boolean' ? [] : [[name, answer]])));

function storedValue(path: readonly string[], field: FieldData): StoreValue {
  return {
    kind: 'field',
    // A state is asked by its name.
    path: field.kind === 'oneOf' ? [...path, 'is'] : path,
    type: storeTypeOf(field),
    many: hasMany(field),
  };
}

function storeTypeOf(field: FieldData): StoreType {
  switch (field.kind) {
    case 'text':
    case 'longText':
    case 'email':
    case 'url':
      return 'text';

    case 'password':
    case 'belongsTo':
      return 'key';

    case 'choice':
      return { rank: field.values };

    case 'oneOf':
      return { rank: Object.keys(field.states) };

    case 'dateTime':
      return field.zone ? 'zonedDateTime' : 'dateTime';

    case 'group':
    case 'file':
    case 'list':
      return 'json';

    default:
      return field.kind;
  }
}

// One value as a store has it; a state is its name already.
const toStored = (field: FieldData, value: unknown): unknown =>
  field.kind === 'oneOf' ? value : valueToJson(singleOf(field), value);

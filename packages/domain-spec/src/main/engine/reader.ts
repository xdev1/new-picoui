import type {
  AnyEntity,
  AnyInclude,
  AnyQuery,
  CheckedCondition,
  Engine,
  FieldData,
  Fields,
  FileValue,
  StoreQuery,
} from '../api/index.js';
import { checkQuery, conditionLeaves, QueryError, wordsOf } from '../reading/check-condition.js';
import { targetOf } from '../reading/fields.js';
import { fieldsToJson } from '../reading/json.js';
import { ownOf } from '../reading/own.js';
import { fieldAt, isQueryable, partsOf } from '../reading/paths.js';
import { isObject, readFields, readValue } from '../reading/read.js';
import { DataError, ofEngine } from './data-error.js';
import { DraftRow } from './draft-row.js';
import type { Moment } from './plan.js';
import { Planner } from './plan.js';
import type { ViewPart } from './record-view.js';
import { recordView } from './record-view.js';
import type { UserRights } from './rights.js';
import type { Answered, RowQuestion, Rows, RowValues } from './rows.js';
import type { Answer } from './tests.js';
import { all, testOf } from './tests.js';

export type { AnyChoicesQuery, AnyPage };
export { editedPaths, Reader };

type AnyPage = { readonly records: readonly RowValues[]; readonly total: number };

type AnyChoicesQuery = {
  readonly id?: string;
  readonly values: RowValues;
  readonly show: readonly string[];
  readonly search?: string;
  readonly page?: { readonly offset: number; readonly limit: number };
};

type Selection = NonNullable<StoreQuery['select']>;

/** Reads the stored records, for the engine's own code or as one user sees them (`rights`). */
class Reader {
  readonly rows: Rows;
  readonly planner: Planner;
  readonly rights: UserRights | undefined;
  readonly #engine: Engine;
  readonly #moment: Moment;
  // For a provider: its records are without provided values, else they would ask each other without end.
  readonly #isForProvider: boolean;

  constructor(engine: Engine, rows: Rows, moment: Moment, rights?: UserRights, isForProvider = false) {
    this.#engine = engine;
    this.#moment = moment;
    this.#isForProvider = isForProvider;
    this.rows = rows;
    this.rights = rights;
    this.planner = new Planner(engine, moment, rights);
  }

  async find(entity: string, query: AnyQuery = {}): Promise<AnyPage> {
    const checked = checkQuery(this.#engine.domain, entity, query);
    const { rows, total } = await this.rows.rows(this.planner.list(checked));

    return { records: await this.#records(entity, rows, checked.include), total };
  }

  async get(entity: string, id: string, include?: AnyInclude): Promise<RowValues | undefined> {
    return this.#one(entity, id, this.planner.may('read', entity), include);
  }

  /**
   * The file at a path of a record, also within a group: nothing else is worked out of the record.
   */
  async file(entity: string, id: string, path: string): Promise<FileValue | undefined> {
    const names = path.split('.');
    const [name = ''] = names;

    if (!isFileAt(this.#fieldsOf(entity), names)) {
      throw new QueryError('path', 'path', `"${entity}.${path}" is no file.`);
    }

    const where = this.planner.may('read', entity);
    const found = where === false
      ? undefined
      : await this.rows.byId(entity, id, questionOf(this.#selection(entity, [name]), where));
    const view = found && await this.#view(entity, found, [name], [name]);

    return names.reduce<unknown>((value, each) => (isObject(value) ? value[each] : undefined), view) as
      | FileValue
      | undefined;
  }

  /** Like `get`, but one that is not there throws. */
  async existing(entity: string, id: string, include?: AnyInclude): Promise<RowValues> {
    return thereIs(await this.get(entity, id, include));
  }

  /** A record as who reads it sees it, also without the right to read it: one they changed. */
  async changed(entity: string, id: string): Promise<RowValues> {
    return thereIs(await this.#one(entity, id, true));
  }

  /**
   * A row with some answers about it, by their names; `undefined` for one that is not there,
   * whatever the right to read it.
   */
  async ask<N extends string>(
    entity: string,
    id: unknown,
    asked: Readonly<Record<N, Answer>>,
  ): Promise<(Pick<Answered, 'row'> & { readonly holds: Readonly<Record<N, boolean>> }) | undefined> {
    const answers = Object.entries<Answer>(asked);
    const select = Object.fromEntries(answers.filter(([, answer]) => typeof answer === 'object')) as Selection;
    const found = await this.rows.byId(entity, id, questionOf(select));

    return found && {
      row: found.row,
      holds: Object.fromEntries(answers.map(([name, answer]) => [name, holdsFor(found, name, answer)])) as Record<
        N,
        boolean
      >,
    };
  }

  /**
   * A record's fields as they are, for a check of several of them. What is provided throws when it
   * is read.
   */
  async view(entity: string, id: string): Promise<RowValues> {
    const names = Object.keys(this.#fieldsOf(entity));
    const found = await this.rows.byId(entity, id, questionOf(this.planner.seen(entity, names)));

    return this.#view(entity, thereIs(found), names);
  }

  /** The records a relation may point to, each only with the fields that are shown. */
  async choices(
    entity: string,
    name: string,
    { id, values, show, search = '', page }: AnyChoicesQuery,
  ): Promise<AnyPage> {
    const { domain } = this.#engine;
    const target = targetOf(ownField(this.#fieldsOf(entity), name, 'field'));

    if (target === undefined) {
      throw new QueryError('path', 'field', `"${entity}.${name}" is no relation.`);
    }

    const query = checkQuery(domain, target, {
      ...(show[0] === undefined ? {} : { sort: show[0] }),
      ...(page === undefined ? {} : { page }),
    });

    for (const each of show.filter((name) => name !== 'id')) {
      ownField(this.#fieldsOf(target), each, 'show');
    }

    const isAllowed = await this.#choiceTest(entity, name, target, values, id);
    const { rows, total } = await this.rows.rows({
      entity: target,
      where: testOf(all([
        this.#shown(target, show),
        isAllowed,
        this.planner.search(target, wordsOf(search), show.filter((each) => isQueryable(domain, target, each))),
      ])),
      sort: this.planner.sort(target, query.sort, 'asked'),
      ...(query.page === undefined ? {} : { page: query.page }),
      select: this.#selection(target, show),
      total: true,
    });

    return { records: await Promise.all(rows.map((each) => this.#related(target, each, show))), total };
  }

  // What the description's `choicesOf` says of a relation, for a form's values.
  async #choiceTest(
    entity: string,
    name: string,
    target: string,
    values: RowValues,
    id: string | undefined,
  ): Promise<Answer> {
    const condition = ownOf(ownOf(this.#engine.domain.choices, entity), name);

    if (condition === undefined) {
      return true;
    }

    const fields = this.#fieldsOf(entity);
    const draft = new DraftRow(this.rows, fieldsToJson(fields, readFields(fields, values, '', [])));
    // What the record itself is does not count against it: a member's own place on the board.
    const refs = id === undefined ? {} : { without: { entity, id } };
    const from = await Promise.all(
      editedPaths(condition).map(async (path) =>
        [path, await draft.values(this.planner.value(entity, path, 'engine', refs))] as const
      ),
    );

    return this.planner.test(target, condition, 'described', { ...refs, from: new Map(from) });
  }

  async #one(entity: string, id: string, where: Answer, include?: AnyInclude): Promise<RowValues | undefined> {
    const found = where === false
      ? undefined
      : await this.rows.byId(entity, id, questionOf(this.planner.selection(entity), where));

    return found && (await this.#records(entity, [found], include))[0];
  }

  // Records with all their values: a user's with its rights, and without what they may not see.
  async #records(entity: string, rows: readonly Answered[], include: AnyInclude = {}): Promise<readonly RowValues[]> {
    const names = Object.keys(this.#fieldsOf(entity));
    const views = await Promise.all(
      rows.map(async (each) => ({ ...(await this.#view(entity, each, names, names)) })),
    );
    const related = await Promise.all(
      Object.entries(include).map(async ([name, fields = []]) =>
        [name, await this.#included(entity, name, fields, views)] as const
      ),
    );

    return rows.map((each, index) => {
      const { hidden, ...values } = views[index] ?? {};

      return {
        ...withoutEmpty(values),
        ...(this.rights === undefined ? {} : { hidden, can: this.#can(entity, each) }),
        related: Object.fromEntries(related.map(([name, found]) => [name, found[index]])),
      };
    });
  }

  // What a relation of some records points to, for each of them.
  async #included(
    entity: string,
    name: string,
    fields: readonly string[],
    records: readonly RowValues[],
  ): Promise<readonly unknown[]> {
    const target = targetOf(fieldAt(this.#engine.domain.model, entity, name));

    if (target === undefined) {
      throw new Error(`"${entity}.${name}" is no relation: nothing of it is included.`);
    }

    const found = await this.#byIds(target, records.flatMap((each) => each[name]), fields, this.#shown(target, fields));
    const others = new Map(
      await Promise.all(
        [...found].map(async ([id, each]) => [id, await this.#related(target, each, fields)] as const),
      ),
    );

    return records.map(({ [name]: value }) => {
      const all = [value].flat().map((id) => others.get(String(id)));

      return Array.isArray(value) ? all.filter((each) => each !== undefined) : all[0];
    });
  }

  // A user sees a record another one names if they may read it, or if all that is asked of it is
  // open.
  #shown = (entity: string, fields: readonly string[]): Answer =>
    fields.length === 0
      ? this.planner.may('read', entity)
      : all(fields.map((each) => this.planner.seesRelated(entity, each)));

  // The rows with these ids that an answer holds for, with what some of their fields need.
  async #byIds(
    entity: string,
    ids: readonly unknown[],
    fields: readonly string[],
    where: Answer,
  ): Promise<ReadonlyMap<string, Answered>> {
    return where === false
      ? new Map()
      : this.rows.byIds(entity, ids, questionOf(this.#selection(entity, fields), where));
  }

  async #related(entity: string, answered: Answered, fields: readonly string[]): Promise<RowValues> {
    const view = await this.#view(entity, answered, fields, fields);

    return withoutEmpty(Object.fromEntries(['id', ...fields].map((name) => [name, view[name]])));
  }

  #can(entity: string, answered: Answered): RowValues {
    const holds = (kind: string, name: string, answer: Answer) => holdsFor(answered, `${kind}:${name}`, answer);

    return {
      ...Object.fromEntries(
        this.planner.rightsOf(entity).map((name) => [name, holds('can', name, this.planner.can(entity, name))]),
      ),
      locked: Object.keys(this.#fieldsOf(entity)).filter((name) =>
        holds('locked', name, this.planner.locked(entity, name))
      ),
    };
  }

  #selection = (entity: string, names: readonly string[]): Selection =>
    this.planner.seen(entity, this.#needed(entity, names));

  // The fields some of a record are made of: what a function makes may need each.
  #needed(entity: string, names: readonly string[]): readonly string[] {
    const isStores = (name: string) => name === 'version' || isQueryable(this.#engine.domain, entity, name);

    return names.every(isStores) ? names : Object.keys(this.#fieldsOf(entity));
  }

  /**
   * A record's fields as who reads it sees them, those that are needed for some of them.
   * `provided`: the ones whose provider is asked. `active`: what is being worked out, to find a
   * value that needs itself.
   */
  async #view(
    entity: string,
    answered: Answered,
    names: readonly string[],
    provided: readonly string[] = [],
    active: ReadonlySet<string> = new Set(),
  ): Promise<RowValues> {
    const fields = this.#fieldsOf(entity);
    const parts = await Promise.all(
      this.#needed(entity, names)
        .filter((name) => Object.hasOwn(fields, name) && !this.#isLeftOut(entity, name))
        .map(async (name) => {
          const part = await this.#part(entity, answered, name, provided.includes(name), active);

          return [name, part] as const;
        }),
    );

    return recordView(entity, answered.row, new Map(parts));
  }

  async #part(
    entity: string,
    answered: Answered,
    name: string,
    isAsked: boolean,
    active: ReadonlySet<string>,
  ): Promise<ViewPart> {
    const { domain } = this.#engine;
    const field = this.#fieldsOf(entity)[name] as FieldData;
    const { row, selected } = answered;

    if (field.restricted && !holdsFor(answered, `sees:${name}`, this.planner.sees(entity, name))) {
      return { kind: 'hidden' };
    }

    if (!field.computed) {
      return { kind: 'value', value: row.values[name] };
    }

    const formula = ownOf(ownOf(domain.formulas, entity), name);

    if (formula?.kind === 'derived') {
      return { kind: 'derived', compute: formula.compute };
    }

    if (formula?.kind === 'provided') {
      return isAsked ? { kind: 'value', value: await this.#provided(entity, row.id, name) } : {
        kind: 'failed',
        error: new Error(`"${entity}.${name}" is provided when its record is read: nothing else can be made of it.`),
      };
    }

    if (isQueryable(domain, entity, name)) {
      const value = selected[`value:${name}`] ?? undefined;

      return { kind: 'value', value: value === undefined ? undefined : readValue(field, value, name, []) };
    }

    const key = `${entity}.${name} ${row.id}`;

    if (formula?.kind !== 'through' || active.has(key)) {
      return { kind: 'failed', error: new Error(`"${entity}.${name}" is computed from itself.`) };
    }

    try {
      return { kind: 'value', value: await this.#at(entity, answered, formula.path, new Set([...active, key])) };
    } catch (error) {
      return { kind: 'failed', error };
    }
  }

  // What is at a path that leads to what a function makes: as who reads it sees each record on it.
  async #at(entity: string, answered: Answered, path: string, active: ReadonlySet<string>): Promise<unknown> {
    const [name, rest] = partsOf(path);
    const value = (await this.#view(entity, answered, [name], [], active))[name];
    const target = targetOf(this.#fieldsOf(entity)[name]);

    if (rest === '' || value === undefined || target === undefined) {
      return rest === '' || value === undefined ? value : (value as RowValues)[rest];
    }

    const [first] = partsOf(rest);
    const ids = [value].flat();
    const others = await this.#byIds(target, ids, [first], this.planner.seesRelated(target, first));
    const found = await Promise.all(
      ids.map(async (id) => {
        const other = others.get(String(id));

        return other && this.#at(target, other, rest, active);
      }),
    );

    return Array.isArray(value) ? found.flat().filter((each) => each !== undefined) : found[0];
  }

  async #provided(entity: string, id: string, name: string): Promise<unknown> {
    const own = new Reader(this.#engine, this.rows, this.#moment, undefined, true);
    const tx = {
      find: (other: AnyEntity, query?: AnyQuery) => own.find(other.name, query),
      get: (other: AnyEntity, otherId: string, options?: { include?: AnyInclude }) =>
        own.existing(other.name, otherId, options?.include),
    };

    const record = await own.existing(entity, id);

    return ofEngine(`${entity}.${name}`, () => this.#engine.provided.get(entity)?.[name]?.({ record, tx } as never));
  }

  #isLeftOut = (entity: string, name: string): boolean =>
    this.#isForProvider && ownOf(ownOf(this.#engine.domain.formulas, entity), name)?.kind === 'provided';

  #fieldsOf(entity: string): Fields {
    const found = ownOf(this.#engine.domain.model.entities, entity);

    if (found === undefined) {
      throw new QueryError('entity', 'entity', `The entity "${entity}" is not in the model.`);
    }

    return found.fields as Fields;
  }
}

// Whether a path leads to a file, through groups alone.
function isFileAt(fields: Fields, [name, ...rest]: readonly string[]): boolean {
  const field = ownOf(fields, name);

  return rest.length === 0 ? field?.kind === 'file' : field?.kind === 'group' && isFileAt(field.fields, rest);
}

// A field that a caller names.
function ownField(fields: Fields, name: string, at: string): FieldData {
  const field = ownOf(fields, name);

  if (field === undefined) {
    throw new QueryError('path', at, `There is no field "${name}".`);
  }

  return field;
}

/** The paths of the edited record a choice depends on. */
const editedPaths = (condition: CheckedCondition): readonly string[] =>
  [...conditionLeaves(condition, '')].flatMap(({ with: operand }) =>
    operand?.kind === 'ref' && operand.ref === 'from' ? [operand.path] : []
  );

const questionOf = (select: Selection, where: Answer = true): RowQuestion => ({
  ...(Object.keys(select).length === 0 ? {} : { select }),
  ...(where === true ? {} : { where: testOf(where) }),
});

const holdsFor = ({ selected }: Answered, name: string, answer: Answer): boolean =>
  typeof answer === 'boolean' ? answer : selected[name] === true;

function thereIs<T>(value: T | undefined): T {
  if (value === undefined) {
    throw new DataError({ kind: 'notFound' });
  }

  return value;
}

const withoutEmpty = (values: RowValues): RowValues =>
  Object.fromEntries(Object.entries(values).filter(([, value]) => value !== undefined));

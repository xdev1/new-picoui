import type {
  AnyEntity,
  AnyInclude,
  AnyQuery,
  AnyRecords,
  Engine,
  FieldData,
  Fields,
  FileValue,
  Handler,
  Problem,
  Rule,
  StoreTest,
} from '../api/index.js';
import { actionKey } from '../dsl/domain-for.js';
import { checkFields, checkTogether } from '../reading/check.js';
import { QueryError } from '../reading/check-condition.js';
import { isBlank, sameValue } from '../reading/compare.js';
import { isUnique, startOf, targetOf } from '../reading/fields.js';
import { valueToJson } from '../reading/json.js';
import { leavesOf, relationsOf } from '../reading/leaves.js';
import { ownOf } from '../reading/own.js';
import { partsOf } from '../reading/paths.js';
import { isObject, readFields, readValue } from '../reading/read.js';
import { DataError, invalid, ofEngine } from './data-error.js';
import { ListRights } from './list-rights.js';
import type { Moment } from './plan.js';
import { editedPaths, Reader } from './reader.js';
import { isMany, typeOf } from './reference.js';
import type { Right } from './rights.js';
import { UserRights } from './rights.js';
import type { Row, Rows, RowValues } from './rows.js';
import { StoreConflict } from './store-conflict.js';
import type { Answer } from './tests.js';
import { all, compare, constant, not, id as rowId, testOf } from './tests.js';
import { Uploads } from './uploads.js';

export type { AnyPlace };
export { Transaction };

type AnyPlace = { readonly before?: string; readonly after?: string; readonly changes?: RowValues };

/** The rules that led to a change, outermost first. */
type Chain = readonly string[];

type Found = { readonly entity: string; readonly row: Row };

type Pointer = Found & {
  readonly name: string;
  readonly onDelete: 'restrict' | 'cascade' | 'clear';
};

type Circumstances = {
  readonly rows: Rows;
  readonly moment: Moment;
  /** The place of a new record without a parent: after all before it. */
  readonly nextPlace: () => number;
  /** Who asked for the change; `undefined`: the engine's own code. */
  readonly user: unknown;
};

// Rules that call each other are ended there.
const MAX_CHAIN = 25;

const keyOf = ({ entity, row }: Found): string => `${entity} ${row.id}`;

/**
 * A change with all its rules, in a transaction of the store. Whatever is refused throws, and who made the transaction
 * gives it up then.
 *
 * What a user asks for (`user`) needs the right; what the engine's own code does (`records()`) needs none.
 */
class Transaction {
  readonly uploads: Uploads;
  readonly #engine: Engine;
  readonly #user: unknown;
  readonly #rows: Rows;
  readonly #moment: Moment;
  readonly #nextPlace: () => number;
  // The engine's own: every record, every field.
  readonly #reader: Reader;
  // The records that are being deleted: a rule of theirs is called once.
  readonly #going = new Set<string>();
  #isDone = false;
  #failure: DataError | StoreConflict | undefined;

  constructor(engine: Engine, { rows, moment, nextPlace, user }: Circumstances) {
    this.#engine = engine;
    this.#user = user;
    this.#rows = rows;
    this.uploads = new Uploads(rows);
    this.#moment = moment;
    this.#nextPlace = nextPlace;
    this.#reader = new Reader(engine, rows, moment);
  }

  /** Throws what a rule was refused, also where it caught that: a change is made as a whole or not at all. */
  check(): void {
    if (this.#failure !== undefined) {
      throw this.#failure;
    }
  }

  /** No change after this: a rule that did not wait for its own is told. */
  end(): void {
    this.#isDone = true;
  }

  /** The records as who asked for the change sees them, with their rights. */
  readerOf = (userId: string | undefined): Reader =>
    new Reader(this.#engine, this.#rows, this.#moment, new UserRights(this.#engine, this.#user, userId));

  /** What the engine's own code gets as `tx`. */
  records(chain: Chain = []): AnyRecords {
    const open = <A extends readonly unknown[], R>(run: (...args: A) => Promise<R>) => async (...args: A) => {
      if (this.#isDone) {
        throw new Error('The transaction is over. A rule or a handler waits for all its changes (`await`).');
      }

      try {
        return await run(...args);
      } catch (error) {
        this.#failure ??= error instanceof StoreConflict ? error : undefined;

        throw error;
      }
    };

    const change = <A extends readonly unknown[], R>(run: (...args: A) => Promise<R>) =>
      open(async (...args: A) => {
        try {
          return await run(...args);
        } catch (error) {
          this.#failure ??= error instanceof DataError ? error : undefined;

          throw error;
        }
      });

    const read = (entity: string, id: string) => this.#reader.existing(entity, id);

    return {
      find: open((entity: AnyEntity, query?: AnyQuery) => this.#reader.find(entity.name, query)),
      get: open((entity: AnyEntity, id: string, options?: { include?: AnyInclude }) =>
        this.#reader.existing(entity.name, id, options?.include)
      ),
      create: change(async (entity: AnyEntity, values: RowValues) =>
        read(entity.name, await this.create(entity.name, values, undefined, chain))
      ),
      update: change(async (entity: AnyEntity, id: string, changes: RowValues) => {
        await this.update(entity.name, id, changes, undefined, chain);

        return read(entity.name, id);
      }),
      remove: change((entity: AnyEntity, ids: readonly string[]) => this.remove(entity.name, ids, undefined, chain)),
      move: change((entity: AnyEntity, id: string, to: AnyPlace) => this.move(entity.name, id, to, undefined, chain)),
      run: change((action: Handler['action'], ...args: readonly unknown[]) => this.run(action, args, undefined, chain)),
    } as unknown as AnyRecords;
  }

  /** Notes an uploaded file, which no record has yet. */
  upload = (id: string, file: File, by: string): Promise<FileValue> =>
    this.uploads.stage(id, file, by, this.#moment, this.#nextPlace());

  /** A first record as it is given: no rule is called for it. Checked by `checkSeed()`, once all are there. */
  async seed(entity: string, { id, ...given }: RowValues): Promise<void> {
    const fields = this.#fieldsOf(entity);

    this.#ownNames(entity, fields, given);

    const values = this.#filled(fields, await this.#taken(fields, given, undefined, 'seed'));
    const row = await this.#newRow(entity, values, typeof id === 'string' ? id : crypto.randomUUID());

    if ((await this.#rows.get(entity, row.id)) !== undefined) {
      throw new Error(`Two first records of "${entity}" have the id "${row.id}".`);
    }

    await this.#rows.put(entity, [row]);
  }

  async checkSeed(entity: string): Promise<void> {
    for (const { row } of (await this.#rows.rows({ entity })).rows) {
      this.#checkFields(entity, row);
      await this.#checkTogether(entity, row.id);
      await this.#checkOthers(entity, row, Object.keys(this.#fieldsOf(entity)), undefined, {});
    }
  }

  async create(entity: string, given: RowValues, user?: Reader, chain: Chain = []): Promise<string> {
    const fields = this.#fieldsOf(entity);

    askedNames(fields, given, 'values');

    // Whatever the record would be. What depends on its values is asked once they are right.
    if (user?.planner.may('create', entity) === false) {
      throw new DataError({ kind: 'forbidden' });
    }

    const named = await this.#taken(fields, given, undefined, user);
    const id = crypto.randomUUID();
    const row = await this.#newRow(
      entity,
      await this.#prepared(entity, id, this.#filled(fields, named), undefined, chain),
      id,
    );

    this.#checkFields(entity, row);
    await this.#rows.put(entity, [row]);
    await this.#checkTogether(entity, id);
    await this.#checkOthers(entity, row, Object.keys(fields), user, named);
    await this.#checkChoices(entity, row, Object.keys(fields));
    await this.#checkRights(entity, id, Object.keys(named), user, 'create');
    await this.#dropGone(entity, [named], row.values);

    await this.#follow(['create', 'save'], entity, row.id, undefined, chain);

    return row.id;
  }

  async update(
    entity: string,
    id: string,
    given: RowValues,
    user?: Reader,
    chain: Chain = [],
    version?: string,
  ): Promise<void> {
    const reader = user ?? this.#reader;
    const own = this.#fieldsOf(entity);

    askedNames(own, given, 'changes');

    const { row, holds } = await this.#allowed(entity, id, user, 'update', {
      ...Object.fromEntries(
        Object.keys(given).filter((name) => own[name]?.restricted).map((
          name,
        ) => [`sees:${name}`, reader.planner.sees(entity, name)]),
      ),
      ...Object.fromEntries(
        Object.keys(given).map((name) => [`change:${name}`, reader.planner.mayChange(entity, name)]),
      ),
    });

    // Before anything is compared: that a hidden value stays the same would tell it.
    if (Object.keys(given).some((name) => holds[`sees:${name}`] === false)) {
      throw new DataError({ kind: 'forbidden' });
    }

    const { values: named, problems } = await this.#read(own, given, row.values, user);
    // One that could not be read is not the one before.
    const isWrong = (name: string) => problems.some(({ field }) => partsOf(field)[0] === name);
    const changed = Object.keys(named).filter((name) => isWrong(name) || !sameValue(row.values[name], named[name]));

    if (changed.some((name) => holds[`change:${name}`] === false)) {
      throw new DataError({ kind: 'forbidden' });
    }

    if (version !== undefined && version !== row.version) {
      throw new DataError({ kind: 'conflict' });
    }

    invalid(problems);

    if (changed.length === 0) {
      return;
    }

    const before = await this.#before(entity, row);
    const { order } = this.#entity(entity);
    const values = await this.#prepared(entity, id, { ...row.values, ...named }, before, chain);
    // With what the rules before the save changed.
    const all = Object.keys(values).filter((name) => !sameValue(row.values[name], values[name]));
    const next = {
      ...row,
      version: crypto.randomUUID(),
      position: order !== undefined && all.includes(order) ? await this.#endOf(entity, values) : row.position,
      values,
    };

    this.#checkFields(entity, next);
    await this.#rows.put(entity, [next]);
    await this.#checkTogether(entity, id);
    await this.#checkOthers(entity, next, all, user, named);
    await this.#checkChoices(entity, next, all);
    await this.#checkRights(entity, id, changed, user, 'update');
    await this.#dropGone(entity, [row.values, named], next.values);

    await this.#follow(['save'], entity, id, before, chain);
  }

  async remove(entity: string, ids: readonly string[], user?: Reader, chain: Chain = []): Promise<void> {
    const allowed = await Promise.all(ids.map((id) => this.#allowed(entity, id, user, 'remove')));
    const start = new Set(allowed.map(({ row }) => row.id));
    const told = new Set<string>();

    let { going, pointers } = await this.#goingWith(entity, start);

    // What a rule changes may take others along.
    for (let next = going; next.length > 0; next = going.filter((each) => !told.has(keyOf(each)))) {
      for (const each of next) {
        const key = keyOf(each);

        told.add(key);

        if (!this.#going.has(key)) {
          this.#going.add(key);

          await this.#follow(['remove'], each.entity, each.row.id, undefined, chain);
        }
      }

      ({ going, pointers } = await this.#goingWith(entity, start));
    }

    const inUse = pointers.find(({ onDelete }) => onDelete !== 'clear');

    if (inUse !== undefined) {
      const count = new Set(pointers.filter((each) => each.entity === inUse.entity).map((each) => each.row.id)).size;

      throw new DataError({ kind: 'notPossible', code: 'inUse', params: { entity: inUse.entity, count } });
    }

    // A record may point there by several of its relations.
    const cleared = [...Map.groupBy(pointers, keyOf).values()].flatMap(([first, ...others]) =>
      first === undefined ? [] : [{ ...first, names: [first, ...others].map(({ name }) => name) }]
    );
    const before = new Map<string, RowValues | undefined>();

    for (const each of cleared) {
      before.set(keyOf(each), await this.#before(each.entity, each.row));
    }

    for (const [name, all] of Map.groupBy(cleared, (each) => each.entity)) {
      await this.#rows.put(
        name,
        all.map(({ row, names }) => ({
          ...row,
          version: crypto.randomUUID(),
          values: { ...row.values, ...Object.fromEntries(names.map((each) => [each, undefined])) },
        })),
      );
    }

    for (const [name, all] of Map.groupBy(going, (each) => each.entity)) {
      await this.#rows.delete(name, all.map(({ row }) => row.id));
      await this.#dropGone(name, all.map(({ row }) => row.values));
    }

    for (const each of cleared) {
      await this.#follow(['save'], each.entity, each.row.id, before.get(keyOf(each)), chain);
    }
  }

  async move(entity: string, id: string, to: AnyPlace, user?: Reader, chain: Chain = []): Promise<void> {
    const { order } = this.#entity(entity);

    if (order === undefined) {
      throw new QueryError('order', 'entity', `"${entity}" has no \`order\`: its records have no places.`);
    }

    askedNames(this.#fieldsOf(entity), to.changes ?? {}, 'to.changes');
    await this.#allowed(entity, id, user, 'update');
    await this.#allowed(entity, to.before ?? to.after, user, 'read');

    if (to.changes !== undefined) {
      await this.update(entity, id, to.changes, user, chain);
    }

    const row = await this.#rows.get(entity, id);
    const other = await this.#rows.get(entity, to.before ?? to.after);

    if (row === undefined || other === undefined || other.values[order] !== row.values[order]) {
      throw new DataError({ kind: 'notFound' });
    }

    if (other.id === row.id) {
      return;
    }

    const others = (await this.#siblingsOf(entity, row.values) ?? []).filter((each) => each.id !== id);
    const index = others.findIndex((each) => each.id === other.id) + (to.before === undefined ? 1 : 0);

    // A place is no change of the record: its version stays, so nobody who edits it gets a conflict.
    await this.#rows.put(
      entity,
      others.toSpliced(index, 0, row).flatMap((each, position) =>
        each.position === position ? [] : [{ ...each, position }]
      ),
    );
  }

  /**
   * Runs an action: with the entity as a whole (`[params]`), with a record (`[id, params]`), or
   * with several, each in its turn (`[ids, params]`).
   */
  async run(
    { entity: { name: entity }, name }: Handler['action'],
    args: readonly unknown[],
    user?: Reader,
    chain: Chain = [],
  ): Promise<unknown> {
    const action = ownOf(ownOf(this.#engine.domain.actions, entity), name);
    const handler = action && this.#engine.handlers.get(actionKey(action));

    if (action === undefined || handler === undefined) {
      throw new QueryError('action', 'action', `There is no action "${entity}.${name}".`);
    }

    const [target, given = {}] = (action.on === 'entity' ? [undefined, ...args] : args) as [unknown, RowValues?];

    askedNames(action.params, given, 'params');

    const paramsOf = async () => {
      const params = this.#filled(action.params, await this.#taken(action.params, given, undefined, user, false));

      invalid(checkFields(action.params, params));
      invalid(await this.#missing(action.params, params, Object.keys(params), user, params));

      return params;
    };
    const call = async (params: RowValues, data: object = {}) =>
      this.#resultOf(action, await this.#call(actionKey(action), chain, handler.handle, { ...data, params }));

    if (action.on === 'entity') {
      if (user !== undefined && !(await new ListRights(this.#engine, user).mayRunOn(entity, name))) {
        throw new DataError({ kind: 'forbidden' });
      }

      return call(await paramsOf());
    }

    const { planner } = user ?? this.#reader;
    const mayRun = async (id: unknown) => {
      const { holds } = await this.#allowed(entity, id, user, { action: name }, {
        possible: planner.possible(entity, name),
      });

      if (!holds.possible) {
        throw new DataError({ kind: 'notPossible', code: 'state' });
      }
    };
    const ids = [target].flat();

    for (const id of ids) {
      await mayRun(id);
    }

    const params = await paramsOf();
    const results: unknown[] = [];

    for (const [index, id] of ids.entries()) {
      // As it is now: the action before may have changed it.
      if (index > 0) {
        await mayRun(id);
      }

      results.push(await call(params, { record: await this.#reader.existing(entity, String(id)) }));
    }

    return Array.isArray(target) ? results : results[0];
  }

  // What a handler gave back, as the action describes it. A wrong one is the engine's own mistake.
  #resultOf(action: Omit<Handler['action'], 'when'>, given: unknown): RowValues | undefined {
    if (Object.keys(action.result).length === 0) {
      return undefined;
    }

    const problems: Problem[] = [];
    const result = readFields(action.result, isObject(given) ? given : {}, '', problems);

    problems.push(...checkFields(action.result, result));

    if (problems.length > 0) {
      const all = problems.map(({ field, code }) => `${field} ${code}`).join(', ');

      throw new Error(`The handler of "${actionKey(action)}" gave no right result: ${all}.`);
    }

    return result;
  }

  // The record, if the user may do it with it, and what else is asked about it.
  async #allowed<N extends string = never>(
    entity: string,
    id: unknown,
    user: Reader | undefined,
    right: Right,
    more: Readonly<Record<N, Answer>> = {} as Readonly<Record<N, Answer>>,
  ): Promise<{ readonly row: Row; readonly holds: Readonly<Record<N, boolean>> }> {
    const reader = user ?? this.#reader;
    const found = await reader.ask<string>(entity, id, {
      ...more,
      reads: reader.planner.may('read', entity),
      may: reader.planner.may(right, entity),
    });

    if (!found?.holds['reads']) {
      throw new DataError({ kind: 'notFound' });
    }

    if (!found.holds['may']) {
      throw new DataError({ kind: 'forbidden' });
    }

    return found as { row: Row; holds: Readonly<Record<N, boolean>> };
  }

  // Also as it is after the change: nobody moves a record to where they may not write.
  async #checkRights(
    entity: string,
    id: string,
    named: readonly string[],
    user: Reader | undefined,
    change: 'create' | 'update',
  ): Promise<void> {
    if (user === undefined) {
      return;
    }

    const { planner } = user;
    const isAllowed = all([
      planner.may(change, entity),
      ...named.map((name) => planner.mayChange(entity, name)),
    ]);

    if (!(await user.ask(entity, id, { isAllowed }))?.holds.isAllowed) {
      throw new DataError({ kind: 'forbidden' });
    }
  }

  // The values that were given, all of them right.
  async #taken(
    fields: Fields,
    given: RowValues,
    before: RowValues | undefined,
    by: Reader | 'seed' | undefined,
    isRecord = true,
  ): Promise<RowValues> {
    const { values, problems } = await this.#read(fields, given, before, by, isRecord);

    invalid(problems);

    return values;
  }

  // The values that were given, read and with the files' own data, and what is wrong with them. An
  // emptied one is among them.
  async #read(
    fields: Fields,
    given: RowValues,
    before: RowValues | undefined,
    by: Reader | 'seed' | undefined,
    // An action's parameters are no record: a file among them is still to be placed, by its
    // handler.
    isRecord = true,
  ): Promise<{ readonly values: RowValues; readonly problems: readonly Problem[] }> {
    const own = Object.fromEntries(Object.keys(given).map((name) => [name, fields[name] as FieldData])) as Fields;
    const problems: Problem[] = [];
    const read = readFields(own, given, '', problems);
    const values = Object.fromEntries(Object.keys(own).map((name) => [name, read[name]]));

    for (const [name, { computed, readOnly }] of Object.entries(own)) {
      // One that stays as it is may be named.
      const isRefused = computed || (readOnly && by instanceof Reader);

      if (isRefused && !(before !== undefined && !computed && sameValue(before[name], values[name]))) {
        problems.push({ field: name, code: 'readOnly' });
      }
    }

    if (by instanceof Reader) {
      problems.push(...this.#readOnlyWithin(own, values, before ?? {}));
    }

    if (by !== 'seed') {
      problems.push(...(await this.#takeFiles(own, values, before ?? {}, by, isRecord)));
    }

    return { values, problems };
  }

  // Of what the engine's own code gives: a wrong name is its mistake, not the caller's.
  #ownNames(entity: string, fields: Fields, given: RowValues): void {
    const name = unknownIn(fields, given);

    if (name !== undefined) {
      throw new Error(`The entity "${entity}" has no field "${name}".`);
    }
  }

  // A read-only field in a group stays as it is, although the group is given as a whole.
  #readOnlyWithin(fields: Fields, values: RowValues, before: RowValues): readonly Problem[] {
    const inner = (all: RowValues) =>
      new Map(
        [...leavesOf(fields, all)]
          .filter(({ path, top, field }) => path !== top && field.readOnly && fields[top]?.readOnly !== true)
          .map(({ path, value }) => [path, value]),
      );
    const [now, then] = [inner(values), inner(before)];

    return [...new Set([...now.keys(), ...then.keys()])]
      .filter((path) => !sameValue(now.get(path), then.get(path)))
      .map((field) => ({ field, code: 'readOnly' }));
  }

  // Of a file only its name is the user's; all else is what was noted when it was uploaded.
  async #takeFiles(
    fields: Fields,
    values: RowValues,
    before: RowValues,
    user: Reader | undefined,
    isRecord: boolean,
  ): Promise<readonly Problem[]> {
    const filesOf = (all: RowValues) =>
      [...leavesOf(fields, all)].filter(({ field }) => field.kind === 'file').map(({ path, value }) => ({
        path,
        value: value as Record<string, unknown>,
      }));
    const own = new Map(filesOf(before).map(({ value }) => [value['id'], value]));

    const problems: Problem[] = [];

    for (const { path, value } of filesOf(values)) {
      const id = String(value['id']);
      const kept = own.get(id);
      // An upload is one file of one record: its content goes with that record.
      const staged = kept === undefined
        ? await this.uploads.staged(id, user && { userId: user.rights?.userId })
        : undefined;
      const known = kept ?? staged;

      if (known === undefined) {
        problems.push({ field: path, code: 'file' });
      } else {
        Object.assign(value, known, { name: value['name'] });

        // So a second place takes it no more.
        if (staged !== undefined && isRecord) {
          await this.uploads.keep(id);
        }
      }
    }

    return problems;
  }

  // All fields of a new record: what is not named has its default.
  #filled(fields: Fields, named: RowValues): RowValues {
    return Object.fromEntries(
      Object.entries(fields)
        .filter(([, { computed }]) => !computed)
        .map(([name, field]) => [
          name,
          Object.hasOwn(named, name) ? named[name] : this.#startOf(field, name),
        ]),
    );
  }

  #startOf(field: FieldData, name: string): unknown {
    return readValue(field, startOf(field, this.#moment.today), name, []);
  }

  // The values with what the rules before the save give; theirs may be read-only fields.
  async #prepared(
    entity: string,
    id: string,
    values: RowValues,
    before: RowValues | undefined,
    chain: Chain,
  ): Promise<RowValues> {
    let now = values;

    for (const { run } of this.#rulesOf(['beforeSave'], entity)) {
      const changes = await this.#call(`beforeSave ${entity}`, chain, run, { id, values: now, before });

      if (isObject(changes)) {
        const fields = this.#fieldsOf(entity);

        this.#ownNames(entity, fields, changes);
        now = { ...now, ...(await this.#taken(fields, changes, now, undefined)) };
      }
    }

    return now;
  }

  async #newRow(entity: string, values: RowValues, id: string): Promise<Row> {
    return { id, version: crypto.randomUUID(), position: await this.#endOf(entity, values), values };
  }

  // The records with the same parent, in their order; none without a parent.
  async #siblingsOf(entity: string, values: RowValues): Promise<readonly Row[] | undefined> {
    const { order } = this.#entity(entity);
    const parent = order === undefined ? undefined : values[order];

    if (order === undefined || typeof parent !== 'string') {
      return undefined;
    }

    const { rows } = await this.#rows.rows({
      entity,
      where: compare(this.#reader.planner.value(entity, order, 'engine'), 'equals', constant([parent])),
    });

    return rows.map(({ row }) => row);
  }

  async #endOf(entity: string, values: RowValues): Promise<number> {
    const siblings = await this.#siblingsOf(entity, values);

    return siblings === undefined ? this.#nextPlace() : (siblings.at(-1)?.position ?? -1) + 1;
  }

  // Each field's own check; where one is wrong, with those of several fields that are not.
  #checkFields(entity: string, { values }: Row): void {
    const fields = this.#fieldsOf(entity);
    const problems = checkFields(fields, values, {
      skip: Object.keys(fields).filter((name) => fields[name]?.computed),
    });

    invalid(
      problems.length === 0
        ? []
        : [...problems, ...checkTogether(this.#engine.domain, entity, values, problems)],
    );
  }

  // The checks of several fields, also computed ones: of a record that is right, else a function of
  // them could not be asked.
  async #checkTogether(entity: string, id: string): Promise<void> {
    const { domain } = this.#engine;

    if ((ownOf(domain.checks, entity) ?? []).length > 0) {
      invalid(checkTogether(domain, entity, await this.#reader.view(entity, id)));
    }
  }

  // What depends on the other records: that a relation's is there, and that a unique value is.
  async #checkOthers(
    entity: string,
    row: Row,
    changed: readonly string[],
    user: Reader | undefined,
    named: RowValues,
  ): Promise<void> {
    const fields = this.#fieldsOf(entity);
    const { link = [] } = this.#entity(entity);
    const taken: Problem[] = [];

    for (const field of changed.filter((name) => isUnique(fields[name]) && !isBlank(row.values[name]))) {
      if (await this.#isTaken(entity, row, [field])) {
        taken.push({ field, code: 'unique' });
      }
    }

    invalid([
      ...(await this.#missing(fields, row.values, changed, user, named)),
      ...taken,
      // A pair is there once.
      ...(changed.some((name) => link.includes(name)) && (await this.#isTaken(entity, row, link))
        ? [{ field: link.at(-1) ?? '', code: 'unique' }]
        : []),
    ]);
  }

  // Whether another record has a row's values of these fields.
  async #isTaken(entity: string, row: Row, names: readonly string[]): Promise<boolean> {
    const fields = this.#fieldsOf(entity);
    const asked = names.map((name) => {
      const value = this.#reader.planner.value(entity, name, 'engine');
      // Of a list or a state a store compares only a part.
      const isWhole = !isMany(value) && typeOf(value) !== 'json' && fields[name]?.kind !== 'oneOf';

      return { name, value, isWhole };
    });
    const isSame = asked.map(({ name, value, isWhole }): StoreTest | true => {
      const own = row.values[name];

      return isBlank(own)
        ? { kind: 'empty', value }
        : !isWhole || compare(value, 'equals', constant([valueToJson(fields[name] as FieldData, own)]));
    });
    const further = asked.filter(({ isWhole }) => !isWhole);
    const { rows } = await this.#rows.rows({
      entity,
      where: testOf(all([...isSame, not(compare(rowId, 'equals', constant([row.id])))])),
      ...(further.length === 0 ? { page: { offset: 0, limit: 1 } } : {}),
    });

    return rows.some(({ row: other }) => further.every(({ name }) => sameValue(other.values[name], row.values[name])));
  }

  // A user names only a record they may: `named` is what they gave, not what a default or a rule
  // set.
  async #missing(
    fields: Fields,
    values: RowValues,
    changed: readonly string[],
    user: Reader | undefined,
    named: RowValues,
  ): Promise<readonly Problem[]> {
    const problems: Problem[] = [];

    for (const { path, field, value, top } of leavesOf(fields, values)) {
      if (field.kind === 'belongsTo' && !field.computed && changed.includes(top)) {
        const isUsers = Object.hasOwn(named, top) && sameValue(named[top], values[top]);
        const { planner } = user ?? this.#reader;
        const other = await this.#reader.ask(field.target, value, {
          mayName: !isUsers || planner.mayName(field.target),
        });

        if (!other?.holds.mayName) {
          problems.push({ field: path, code: 'notFound' });
        }
      }
    }

    return problems;
  }

  // Only where a value the choice depends on changes: an item whose presenter left the board can still be edited.
  async #checkChoices(entity: string, row: Row, changed: readonly string[]): Promise<void> {
    const { planner } = this.#reader;
    const without = { entity, id: row.id };
    const wrong: string[] = [];

    for (const [name, condition] of Object.entries(ownOf(this.#engine.domain.choices, entity) ?? {})) {
      const paths = editedPaths(condition);
      const target = targetOf(this.#fieldsOf(entity)[name]);

      if (
        target === undefined || ![name, ...paths.map((each) => partsOf(each)[0])].some((each) => changed.includes(each))
      ) {
        continue;
      }

      const own = await this.#rows.byId(entity, row.id, {
        select: Object.fromEntries(paths.map((path) => [path, planner.value(entity, path, 'engine', { without })])),
      });
      const from = new Map(paths.map((path) => [path, valuesOf(own?.selected[path])]));
      const fits = planner.test(target, condition, 'described', { from, without });
      const chosen = await this.#rows.byIds(target, [row.values[name]].flat(), { select: { fits } });

      if ([...chosen.values()].some(({ selected }) => selected['fits'] !== true)) {
        wrong.push(name);
      }
    }

    invalid(wrong.map((field) => ({ field, code: 'choice' })));
  }

  // The given ones with those that go along by `cascade`, and who else points to any of them. Level by level: a query
  // per relation for all records of a level, however many these are.
  async #goingWith(
    entity: string,
    ids: Iterable<string>,
  ): Promise<{ readonly going: readonly Found[]; readonly pointers: readonly Pointer[] }> {
    const going = new Map<string, Found>();
    const found: Pointer[] = [];

    let level: readonly Found[] = [...(await this.#rows.byIds(entity, ids)).values()].map(({ row }) => ({
      entity,
      row,
    }));

    while (level.length > 0) {
      const next: Pointer[] = [];

      for (const each of level) {
        going.set(keyOf(each), each);
      }

      for (const [target, all] of Map.groupBy(level, (each) => each.entity)) {
        next.push(...await this.#pointersTo(target, all.map(({ row }) => row.id)));
      }

      found.push(...next);
      level = [
        ...new Map(
          next
            .filter((each) => each.onDelete === 'cascade' && !going.has(keyOf(each)))
            .map((each) => [keyOf(each), { entity: each.entity, row: each.row }]),
        ).values(),
      ];
    }

    return { going: [...going.values()], pointers: found.filter((each) => !going.has(keyOf(each))) };
  }

  // Within a group, a list or a state a relation holds the other record, whatever its `onDelete`.
  async #pointersTo(target: string, ids: readonly string[]): Promise<readonly Pointer[]> {
    const pointers: Pointer[] = [];

    for (const { name: entity, fields } of Object.values(this.#engine.domain.model.entities)) {
      for (const { path, field } of relationsOf(fields as Fields)) {
        if (field.target !== target) {
          continue;
        }

        const { rows } = await this.#rows.rows({
          entity,
          where: compare({ kind: 'field', path, type: 'key', many: true }, 'equals', constant(ids)),
        });
        const [name = ''] = path;
        const onDelete = path.length === 1 ? field.onDelete : 'restrict';

        pointers.push(...rows.map(({ row }) => ({ entity, row, name, onDelete })));
      }
    }

    return pointers;
  }

  // The files a record had, or was given, and does not have now.
  async #dropGone(entity: string, before: readonly RowValues[], after: RowValues = {}): Promise<void> {
    const filesOf = (values: RowValues) =>
      [...leavesOf(this.#fieldsOf(entity), values)]
        .filter(({ field }) => field.kind === 'file')
        .map(({ value }) => String((value as RowValues)['id']));
    const kept = new Set(filesOf(after));

    await this.uploads.drop(before.flatMap(filesOf).filter((id) => !kept.has(id)));
  }

  #rulesOf = (kinds: readonly Rule['kind'][], entity: string) =>
    this.#engine.rules.filter((each) => each.entity === entity && kinds.includes(each.kind));

  // The record before a change, where a rule asks for it.
  async #before(entity: string, row: Row): Promise<RowValues | undefined> {
    return this.#rulesOf(['save', 'beforeSave'], entity).length === 0
      ? undefined
      : this.#reader.existing(entity, row.id);
  }

  async #follow(
    kinds: readonly Rule['kind'][],
    entity: string,
    id: string,
    before: RowValues | undefined,
    chain: Chain,
  ): Promise<void> {
    for (const { kind, run } of this.#rulesOf(kinds, entity)) {
      const record = await this.#reader.get(entity, id);

      // A rule before deleted it.
      if (record === undefined) {
        return;
      }

      await this.#call(`${kind} ${entity}`, chain, run, { record, before });
    }
  }

  async #call(name: string, chain: Chain, run: (data: never) => unknown, data: object): Promise<unknown> {
    const next = [...chain, name];

    if (next.length > MAX_CHAIN) {
      throw new Error(`The rules call each other without end: ${next.slice(-6).join(' → ')}.`);
    }

    const reject = (field: string, code: string, params?: RowValues) =>
      invalid([{ field, code, ...(params === undefined ? {} : { params }) }]);

    return ofEngine(
      name,
      () => run({ ...data, user: this.#user, today: this.#moment.today, tx: this.records(next), reject } as never),
    );
  }

  #entity(name: string): AnyEntity {
    const found = ownOf(this.#engine.domain.model.entities, name);

    if (found === undefined) {
      throw new QueryError('entity', 'entity', `The entity "${name}" is not in the model.`);
    }

    return found;
  }

  #fieldsOf = (entity: string): Fields => this.#entity(entity).fields as Fields;
}

const unknownIn = (fields: Fields, given: RowValues): string | undefined =>
  Object.keys(given).find((name) => !Object.hasOwn(fields, name));

// The names that a caller gives: before anything is said of the record.
function askedNames(fields: Fields, given: RowValues, at: string): void {
  const name = unknownIn(fields, given);

  if (name !== undefined) {
    throw new QueryError('path', `${at}.${name}`, `There is no field "${name}".`);
  }
}

// What was selected of a row, as a list.
const valuesOf = (selected: unknown): readonly unknown[] =>
  Array.isArray(selected) ? selected : isBlank(selected) ? [] : [selected];

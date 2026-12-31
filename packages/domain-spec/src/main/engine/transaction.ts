import type {
  AnyEntity,
  AnyRecords,
  AnyWhere,
  Condition,
  Engine,
  FieldData,
  Fields,
  FileStore,
  Handler,
  Problem,
  Ref,
  Rule,
} from '../api/index.js';
import { actionKey } from '../dsl/domain-for.js';
import { checkFields, checkRecord } from '../reading/check.js';
import { isBlank, sameValue } from '../reading/compare.js';
import { isUnique, startOf, targetOf } from '../reading/fields.js';
import { leavesOf } from '../reading/leaves.js';
import { partsOf } from '../reading/paths.js';
import { isObject, readFields, readValue } from '../reading/read.js';
import { DataError, invalid } from './data-error.js';
import { everyOf, filterBy, someOf } from './each.js';
import { Evaluator } from './evaluate.js';
import type { AnyInclude, AnyQuery } from './reader.js';
import { Reader } from './reader.js';
import { UserRights } from './rights.js';
import type { Row, Rows, RowValues } from './rows.js';
import { storedValues } from './stored.js';

export type { AnyPlace };
export { Transaction };

type AnyPlace = { readonly before?: string; readonly after?: string; readonly changes?: RowValues };

/** The rules that led to a change, outermost first. */
type Chain = readonly string[];

type Pointer = {
  readonly entity: string;
  readonly row: Row;
  readonly name: string;
  readonly onDelete: 'restrict' | 'cascade' | 'clear';
};

// Rules that call each other are ended there.
const MAX_CHAIN = 25;

const isRef = (value: unknown): value is Ref => typeof value === 'object' && value !== null && 'ref' in value;

/**
 * A change with all its rules, in a transaction of the store. Whatever is refused throws, and who made the transaction
 * gives it up then.
 *
 * What a user asks for (`user`) needs the right; what the engine's own code does (`records()`) needs none.
 */
class Transaction {
  /** The uploads the records have now. */
  readonly keptFiles = new Set<string>();
  /** The files no record has any more. */
  readonly droppedFiles = new Set<string>();
  // The uploads that became a record's file in this transaction: a second place takes none of them.
  readonly #placed = new Set<string>();
  readonly #engine: Engine;
  readonly #user: unknown;
  readonly #files: FileStore;
  readonly #rows: Rows;
  readonly #evaluator: Evaluator;
  readonly #reader: Reader;
  // The records that are being deleted: a rule of theirs is called once.
  readonly #going = new Set<string>();
  #isDone = false;
  #failure: DataError | undefined;

  /** `user`: who asked for the change; `undefined`: the engine's own code. */
  constructor(engine: Engine, rows: Rows, files: FileStore, user?: unknown) {
    this.#engine = engine;
    this.#user = user;
    this.#files = files;
    this.#rows = rows;
    this.#evaluator = new Evaluator(engine.domain, rows);
    this.#reader = new Reader(engine, this.#evaluator);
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

  /** The rights of who asked for the change. */
  rights = (userId: string | undefined): UserRights =>
    new UserRights(this.#engine, this.#user, this.#evaluator, userId);

  /** A record after the user's change, as they see it. */
  async seen(entity: string, id: string, user: UserRights): Promise<RowValues> {
    const row = await this.#rows.get(entity, id);

    // A rule deleted it.
    if (row === undefined) {
      throw new DataError({ kind: 'notFound' });
    }

    return new Reader(this.#engine, this.#evaluator, user).record(entity, row);
  }

  /** What the engine's own code gets as `tx`. */
  records(chain: Chain = []): AnyRecords {
    const open = <A extends readonly unknown[], R>(run: (...args: A) => Promise<R>) => async (...args: A) => {
      if (this.#isDone) {
        throw new Error('The transaction is over. A rule or a handler waits for all its changes (`await`).');
      }

      return run(...args);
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

  /** A first record as it is given: no rule is called for it. Checked by `checkSeed()`, once all are there. */
  async seed(entity: string, { id, ...given }: RowValues): Promise<void> {
    const fields = this.#fieldsOf(entity);
    const values = this.#filled(fields, await this.#taken(fields, given, undefined, 'seed'));
    const row = await this.#newRow(entity, values, typeof id === 'string' ? id : crypto.randomUUID());

    if ((await this.#rows.get(entity, row.id)) !== undefined) {
      throw new Error(`Two first records of "${entity}" have the id "${row.id}".`);
    }

    await this.#rows.put(entity, row);
  }

  async checkSeed(entity: string): Promise<void> {
    for (const row of await this.#rows.all(entity)) {
      await this.#checkValues(entity, row);
      await this.#checkOthers(entity, row, Object.keys(this.#fieldsOf(entity)), undefined, {});
    }
  }

  async create(entity: string, given: RowValues, user?: UserRights, chain: Chain = []): Promise<string> {
    const fields = this.#fieldsOf(entity);
    const named = await this.#taken(fields, given, undefined, user);
    const id = crypto.randomUUID();
    const row = await this.#newRow(
      entity,
      await this.#prepared(entity, id, this.#filled(fields, named), undefined, chain),
      id,
    );

    await this.#checkValues(entity, row);
    await this.#rows.put(entity, row);
    await this.#checkRights(entity, row, Object.keys(named), user, 'create');
    await this.#checkOthers(entity, row, Object.keys(fields), user, named);
    await this.#checkChoices(entity, row, Object.keys(fields));

    await this.#follow(['create', 'save'], entity, row.id, undefined, chain);

    return row.id;
  }

  async update(
    entity: string,
    id: string,
    given: RowValues,
    user?: UserRights,
    chain: Chain = [],
    version?: string,
  ): Promise<void> {
    const row = await this.#allowed(entity, id, user, 'update');

    if (version !== undefined && version !== row.version) {
      throw new DataError({ kind: 'conflict' });
    }

    // Before anything is compared: that a hidden value stays the same would tell it.
    if (await someOf(Object.keys(given), (name) => this.#isHidden(entity, row, name, user))) {
      throw new DataError({ kind: 'forbidden' });
    }

    const named = await this.#taken(this.#fieldsOf(entity), given, row.values, user);
    const changed = Object.keys(named).filter((name) => !sameValue(row.values[name], named[name]));

    if (changed.length === 0) {
      return;
    }

    if (user !== undefined && !(await everyOf(changed, (name) => user.mayChange(entity, row, name)))) {
      throw new DataError({ kind: 'forbidden' });
    }

    const before = await this.#before(entity, row);
    const { order } = this.#evaluator.entity(entity);
    const values = await this.#prepared(entity, id, { ...row.values, ...named }, before, chain);
    // With what the rules before the save changed.
    const all = Object.keys(values).filter((name) => !sameValue(row.values[name], values[name]));
    const next = {
      ...row,
      version: crypto.randomUUID(),
      position: order !== undefined && all.includes(order) ? await this.#endOf(entity, values) : row.position,
      values,
    };

    await this.#checkValues(entity, next);
    await this.#rows.put(entity, next);
    await this.#checkRights(entity, next, changed, user, 'update');
    await this.#checkOthers(entity, next, all, user, named);
    await this.#checkChoices(entity, next, all);
    this.#noteDropped(entity, row, next);

    await this.#follow(['save'], entity, id, before, chain);
  }

  async remove(entity: string, ids: readonly string[], user?: UserRights, chain: Chain = []): Promise<void> {
    const start: { entity: string; row: Row }[] = [];

    for (const id of new Set(ids)) {
      start.push({ entity, row: await this.#allowed(entity, id, user, 'remove') });
    }

    const told = new Set<string>();
    const keyOf = (each: { entity: string; row: Row }) => `${each.entity} ${each.row.id}`;

    let going = await this.#goingWith(start);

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

      going = await this.#goingWith(start);
    }

    const goes = new Set(going.map(keyOf));
    const pointers: (Pointer & { readonly id: string })[] = [];

    for (const { entity: target, row } of going) {
      for (const each of await this.#pointersTo(target, row.id)) {
        if (!goes.has(keyOf(each))) {
          pointers.push({ ...each, id: row.id });
        }
      }
    }

    const inUse = pointers.find(({ onDelete }) => onDelete !== 'clear');

    if (inUse !== undefined) {
      const count = new Set(pointers.filter((each) => each.entity === inUse.entity).map((each) => each.row.id)).size;

      throw new DataError({ kind: 'notPossible', code: 'inUse', params: { entity: inUse.entity, count } });
    }

    const cleared = new Map<string, { entity: string; id: string; before: RowValues | undefined }>();

    for (const pointer of pointers) {
      const key = keyOf(pointer);

      if (!cleared.has(key)) {
        const before = await this.#before(pointer.entity, pointer.row);

        cleared.set(key, { entity: pointer.entity, id: pointer.row.id, before });
      }
    }

    for (const { entity: other, row: { id: otherId }, name, id } of pointers) {
      const row = await this.#rows.get(other, otherId);

      if (row !== undefined) {
        const value = row.values[name];

        await this.#rows.put(other, {
          ...row,
          version: crypto.randomUUID(),
          values: { ...row.values, [name]: Array.isArray(value) ? value.filter((each) => each !== id) : undefined },
        });
      }
    }

    for (const { entity: name, row } of going) {
      await this.#rows.delete(name, row.id);
      this.#noteDropped(name, row);
    }

    for (const { entity: name, id, before } of cleared.values()) {
      await this.#follow(['save'], name, id, before, chain);
    }
  }

  async move(entity: string, id: string, to: AnyPlace, user?: UserRights, chain: Chain = []): Promise<void> {
    const { order } = this.#evaluator.entity(entity);

    if (order === undefined) {
      throw new Error(`"${entity}" has no \`order\`: its records have no places.`);
    }

    if (to.changes === undefined) {
      await this.#allowed(entity, id, user, 'update');
    } else {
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

    const others = (await this.#siblingsOf(entity, row.values)).filter((each) => each.id !== id);
    const index = others.findIndex((each) => each.id === other.id) + (to.before === undefined ? 1 : 0);

    // A place is no change of the record: its version stays, so nobody who edits it gets a conflict.
    for (const [position, each] of others.toSpliced(index, 0, row).entries()) {
      if (each.position !== position) {
        await this.#rows.put(entity, { ...each, position });
      }
    }
  }

  /**
   * Runs an action: with the entity as a whole (`[params]`), with a record (`[id, params]`), or
   * with several, each in its turn (`[ids, params]`).
   */
  async run(
    { entity: { name: entity }, name }: Handler['action'],
    args: readonly unknown[],
    user?: UserRights,
    chain: Chain = [],
  ): Promise<unknown> {
    const action = this.#engine.domain.actions[entity]?.[name];
    const handler = action && this.#engine.handlers.get(actionKey(action));

    if (action === undefined || handler === undefined) {
      throw new Error(`There is no action "${entity}.${name}".`);
    }

    const [target, given = {}] = (action.on === 'entity' ? [undefined, ...args] : args) as [unknown, RowValues?];
    const params = this.#filled(action.params, await this.#taken(action.params, given, undefined, user, false));

    invalid(checkFields(action.params, params));
    invalid(await this.#missing(action.params, params, Object.keys(params), user, params));

    const call = async (data: object) =>
      this.#resultOf(action, await this.#call(actionKey(action), chain, handler.handle, { ...data, params }));

    if (action.on === 'entity') {
      if ((await user?.mayRunOn(entity, name)) === false) {
        throw new DataError({ kind: 'forbidden' });
      }

      return call({});
    }

    const results: unknown[] = [];

    for (const id of [target].flat()) {
      // As it is now: an action before may have changed it.
      const row = await this.#rows.get(entity, id);

      if (row === undefined || (await user?.reads(entity, row)) === false) {
        throw new DataError({ kind: 'notFound' });
      }

      if ((await user?.may({ action: name }, entity, row)) === false) {
        throw new DataError({ kind: 'forbidden' });
      }

      if (!(await new Reader(this.#engine, this.#evaluator, user).isPossible(entity, row, name))) {
        throw new DataError({ kind: 'notPossible', code: 'state' });
      }

      results.push(await call({ record: await this.#reader.record(entity, row) }));
    }

    return Array.isArray(target) ? results : results[0];
  }

  // What a handler gave back, as the action describes it. A wrong one is the engine's own mistake.
  #resultOf(action: Handler['action'], given: unknown): RowValues | undefined {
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

  // The record, if the user may change it.
  async #allowed(
    entity: string,
    id: string,
    user: UserRights | undefined,
    change: 'update' | 'remove',
  ): Promise<Row> {
    const row = await this.#rows.get(entity, id);

    if (row === undefined || (await user?.reads(entity, row)) === false) {
      throw new DataError({ kind: 'notFound' });
    }

    if ((await user?.may(change, entity, row)) === false) {
      throw new DataError({ kind: 'forbidden' });
    }

    return row;
  }

  // Also as it is after the change: nobody moves a record to where they may not write.
  async #checkRights(
    entity: string,
    row: Row,
    named: readonly string[],
    user: UserRights | undefined,
    change: 'create' | 'update',
  ): Promise<void> {
    if (
      user !== undefined
      && !((await user.may(change, entity, row)) && (await everyOf(named, (name) => user.mayChange(entity, row, name))))
    ) {
      throw new DataError({ kind: 'forbidden' });
    }
  }

  async #isHidden(entity: string, row: Row, name: string, user: UserRights | undefined): Promise<boolean> {
    return this.#fieldsOf(entity)[name]?.restricted === true && (await user?.sees(entity, row, name)) === false;
  }

  // The values that were given, read and with the files' own data. An emptied one is among them.
  async #taken(
    fields: Fields,
    given: RowValues,
    before: RowValues | undefined,
    by: UserRights | 'seed' | undefined,
    // An action's parameters are no record: a file among them is still to be placed, by its handler.
    isRecord = true,
  ): Promise<RowValues> {
    const names = Object.keys(given);
    const own = Object.fromEntries(
      names.flatMap((name) => (Object.hasOwn(fields, name) ? [[name, fields[name] as FieldData]] : [])),
    ) as Fields;
    const problems: Problem[] = names
      .filter((name) => !Object.hasOwn(own, name))
      .map((field) => ({ field, code: 'unknown' }));

    const read = readFields(own, given, '', problems);
    const values = Object.fromEntries(Object.keys(own).map((name) => [name, read[name]]));

    for (const [name, { computed, readOnly }] of Object.entries(own)) {
      // One that stays as it is may be named.
      const isRefused = computed || (readOnly && by instanceof UserRights);

      if (isRefused && !(before !== undefined && !computed && sameValue(before[name], values[name]))) {
        problems.push({ field: name, code: 'readOnly' });
      }
    }

    if (by instanceof UserRights) {
      problems.push(...this.#readOnlyWithin(own, values, before ?? {}));
    }

    if (by !== 'seed') {
      problems.push(...(await this.#takeFiles(own, values, before ?? {}, by, isRecord)));
    }

    invalid(problems);

    return values;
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
    user: UserRights | undefined,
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
      const staged = kept === undefined && !this.#placed.has(id)
        ? await this.#files.staged(id, user?.userId)
        : undefined;
      const known = kept ?? staged;

      if (known === undefined) {
        problems.push({ field: path, code: 'file' });
      } else {
        Object.assign(value, known, { name: value['name'] });
        this.keptFiles.add(id);

        if (staged !== undefined && isRecord) {
          this.#placed.add(id);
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
    return readValue(field, startOf(field, this.#engine.domain.today), name, []);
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

      if (typeof changes === 'object' && changes !== null) {
        now = { ...now, ...(await this.#taken(this.#fieldsOf(entity), changes as RowValues, now, undefined)) };
      }
    }

    return now;
  }

  async #newRow(entity: string, values: RowValues, id: string): Promise<Row> {
    return { id, version: crypto.randomUUID(), position: await this.#endOf(entity, values), values };
  }

  async #siblingsOf(entity: string, values: RowValues): Promise<readonly Row[]> {
    const { order } = this.#evaluator.entity(entity);
    const parent = order === undefined ? undefined : values[order];

    return order === undefined || typeof parent !== 'string'
      ? []
      : (await this.#rows.pointingTo(entity, order, parent)).toSorted((a, b) => a.position - b.position);
  }

  #endOf = async (entity: string, values: RowValues): Promise<number> =>
    ((await this.#siblingsOf(entity, values)).at(-1)?.position ?? -1) + 1;

  // Each field's own check, then those of several fields.
  async #checkValues(entity: string, row: Row): Promise<void> {
    const fields = this.#fieldsOf(entity);
    const skip = Object.keys(fields).filter((name) => fields[name]?.computed);
    const isRight = checkFields(fields, row.values, { skip }).length === 0;

    // The computed values only of a record that is right: a function of its start needs one.
    const values = isRight ? await this.#evaluator.view(entity, row) : row.values;

    invalid(checkRecord(this.#engine.domain, this.#evaluator.entity(entity), values, { skip }));
  }

  // What depends on the other records: that a relation's is there, and that a unique value is.
  async #checkOthers(
    entity: string,
    row: Row,
    changed: readonly string[],
    user: UserRights | undefined,
    named: RowValues,
  ): Promise<void> {
    const fields = this.#fieldsOf(entity);
    const { link = [] } = this.#evaluator.entity(entity);
    const unique = changed.filter((name) => isUnique(fields[name]) && !isBlank(row.values[name]));

    invalid([
      ...(await this.#missing(fields, row.values, changed, user, named)),
      ...(await filterBy(unique, (name) => this.#isTaken(entity, row, [name]))).map((field) => ({
        field,
        code: 'unique',
      })),
      // A pair is there once.
      ...(changed.some((name) => link.includes(name)) && (await this.#isTaken(entity, row, link))
        ? [{ field: link.at(-1) ?? '', code: 'unique' }]
        : []),
    ]);
  }

  // Whether another record has a row's values of these fields. The store is asked for those it compares itself.
  async #isTaken(entity: string, row: Row, names: readonly string[]): Promise<boolean> {
    const values = Object.fromEntries(names.map((name) => [name, row.values[name]]));
    const where = storedValues(this.#engine.domain, this.#evaluator.entity(entity), values, { seesRestricted: true });
    const isAll = Object.keys(where).length === names.length && names.every((name) => !isBlank(values[name]));
    const others = isAll
      ? await this.#rows.query(entity, { where: { kind: 'where', where } })
      : await this.#rows.all(entity);

    return others.some((each) =>
      each.id !== row.id && names.every((name) => sameValue(each.values[name], row.values[name]))
    );
  }

  // A user names only a record they may: `named` is what they gave, not what a default or a rule
  // set.
  async #missing(
    fields: Fields,
    values: RowValues,
    changed: readonly string[],
    user: UserRights | undefined,
    named: RowValues,
  ): Promise<readonly Problem[]> {
    const problems: Problem[] = [];

    for (const { path, field, value, top } of leavesOf(fields, values)) {
      if (field.kind === 'belongsTo' && !field.computed && changed.includes(top)) {
        const other = await this.#rows.get(field.target, value);
        const isUsers = Object.hasOwn(named, top) && sameValue(named[top], values[top]);

        if (other === undefined || (isUsers && (await user?.mayName(field.target, other)) === false)) {
          problems.push({ field: path, code: 'notFound' });
        }
      }
    }

    return problems;
  }

  // Only where a value the choice depends on changes: an item whose presenter left the board can still be edited.
  async #checkChoices(entity: string, row: Row, changed: readonly string[]): Promise<void> {
    const choices = Object.entries(this.#engine.domain.choices[entity] ?? {})
      .filter(([name, condition]) => [name, ...namesFrom(condition)].some((each) => changed.includes(each)));

    if (choices.length === 0) {
      return;
    }

    const others = this.#evaluator.without(entity, row.id);

    const wrong = await filterBy(choices, ([name]) =>
      someOf([row.values[name]].flat(), async (id) => {
        const other = await this.#rows.get(targetOf(this.#fieldsOf(entity)[name]) ?? '', id);

        return other !== undefined && !(await others.mayPointTo(entity, row, name, other));
      }));

    invalid(wrong.map(([field]) => ({ field, code: 'choice' })));
  }

  // Those that go with the given ones, by `cascade`.
  async #goingWith(
    start: readonly { entity: string; row: Row }[],
  ): Promise<readonly { entity: string; row: Row }[]> {
    const all = new Map<string, { entity: string; row: Row }>();
    const add = async (entity: string, id: string): Promise<void> => {
      const row = await this.#rows.get(entity, id);
      const key = `${entity} ${id}`;

      if (row !== undefined && !all.has(key)) {
        all.set(key, { entity, row });

        for (const each of await this.#pointersTo(entity, id)) {
          if (each.onDelete === 'cascade') {
            await add(each.entity, each.row.id);
          }
        }
      }
    };

    for (const { entity, row } of start) {
      await add(entity, row.id);
    }

    return [...all.values()];
  }

  // Within a group, a list or a state a relation holds the other record, whatever its `onDelete`.
  async #pointersTo(target: string, id: string): Promise<readonly Pointer[]> {
    const pointers: Pointer[] = [];

    for (const { name: entity, fields } of Object.values(this.#engine.domain.model.entities)) {
      for (const [name, field] of Object.entries(fields as Fields)) {
        if (field.computed) {
          continue;
        }

        if (field.kind === 'belongsTo') {
          const rows = field.target === target ? await this.#rows.pointingTo(entity, name, id) : [];

          pointers.push(...rows.map((row) => ({ entity, row, name, onDelete: field.onDelete })));
        } else if ('fields' in field || 'states' in field) {
          const rows = (await this.#rows.all(entity)).filter((row) =>
            [...leavesOf({ [name]: field }, row.values)].some((leaf) =>
              targetOf(leaf.field) === target && leaf.value === id
            )
          );

          pointers.push(...rows.map((row) => ({ entity, row, name, onDelete: 'restrict' as const })));
        }
      }
    }

    return pointers;
  }

  #noteDropped(entity: string, before: Row, after?: Row): void {
    const filesOf = ({ values }: Row) =>
      [...leavesOf(this.#fieldsOf(entity), values)]
        .filter(({ field }) => field.kind === 'file')
        .map(({ value }) => String((value as RowValues)['id']));
    const kept = new Set(after === undefined ? [] : filesOf(after));

    for (const id of filesOf(before)) {
      if (!kept.has(id)) {
        this.droppedFiles.add(id);
      }
    }
  }

  #rulesOf = (kinds: readonly Rule['kind'][], entity: string) =>
    this.#engine.rules.filter((each) => each.entity === entity && kinds.includes(each.kind));

  // The record before a change, where a rule asks for it.
  async #before(entity: string, row: Row): Promise<RowValues | undefined> {
    return this.#rulesOf(['save', 'beforeSave'], entity).length === 0 ? undefined : this.#reader.record(entity, row);
  }

  async #follow(
    kinds: readonly Rule['kind'][],
    entity: string,
    id: string,
    before: RowValues | undefined,
    chain: Chain,
  ): Promise<void> {
    for (const { kind, run } of this.#rulesOf(kinds, entity)) {
      const row = await this.#rows.get(entity, id);

      // A rule before deleted it.
      if (row === undefined) {
        return;
      }

      await this.#call(`${kind} ${entity}`, chain, run, { record: await this.#reader.record(entity, row), before });
    }
  }

  async #call(name: string, chain: Chain, run: (data: never) => unknown, data: object): Promise<unknown> {
    const next = [...chain, name];

    if (next.length > MAX_CHAIN) {
      throw new Error(`The rules call each other without end: ${next.slice(-6).join(' → ')}.`);
    }

    const reject = (field: string, code: string, params?: RowValues) =>
      invalid([{ field, code, ...(params === undefined ? {} : { params }) }]);

    return run({ ...data, user: this.#user, tx: this.records(next), reject } as never);
  }

  #fieldsOf(entity: string): Fields {
    return this.#evaluator.entity(entity).fields as Fields;
  }
}

// The fields of the edited record a choice depends on.
function namesFrom(condition: Condition): readonly string[] {
  switch (condition.kind) {
    case 'where':
    case 'exists':
      return Object.values(condition.where as AnyWhere)
        .filter(isRef)
        .flatMap(({ ref, path = '' }) => (ref === 'from' ? [partsOf(path)[0]] : []));

    case 'not':
      return namesFrom(condition.condition);

    default:
      return condition.conditions.flatMap(namesFrom);
  }
}

import type {
  AnyEntity,
  AnyRecords,
  AnyWhere,
  Condition,
  FieldData,
  Fields,
  Handler,
  Problem,
  Ref,
  Rule,
  Server,
} from '../api/index.js';
import { checkFields, checkRecord } from '../reading/check.js';
import { isBlank, sameValue } from '../reading/compare.js';
import { leavesOf } from '../reading/leaves.js';
import { partsOf } from '../reading/paths.js';
import { readFields, readValue } from '../reading/read.js';
import { DataError, invalid } from './data-error.js';
import { Evaluator } from './evaluate.js';
import type { FileContents } from './files.js';
import type { AnyInclude, AnyQuery } from './reader.js';
import { Reader } from './reader.js';
import { UserRights } from './rights.js';
import type { Row, RowValues, Tables } from './tables.js';

export type { AnyPlace };
export { Transaction };

type AnyPlace = { readonly before?: string; readonly after?: string; readonly changes?: RowValues };

/** The rules that led to a change, outermost first. */
type Chain = readonly string[];

type Pointer = { readonly entity: string; readonly row: Row; readonly name: string; readonly field: FieldData };

// Rules that call each other are ended there.
const MAX_CHAIN = 25;

const isRef = (value: unknown): value is Ref => typeof value === 'object' && value !== null && 'ref' in value;

/**
 * A change with all its rules, on a copy of the records. Whatever is refused throws; who made the transaction takes
 * `tables` once all is done.
 *
 * What a user asks for (`user`) needs the right; what the server's own code does (`records()`) needs none.
 */
class Transaction {
  readonly tables: Tables;
  /** The uploads the records have now. */
  readonly keptFiles = new Set<string>();
  /** The files no record has any more. */
  readonly droppedFiles = new Set<string>();
  readonly #server: Server;
  readonly #user: unknown;
  readonly #files: FileContents;
  readonly #evaluator: Evaluator;
  readonly #reader: Reader;
  // The records that are being deleted: a rule of theirs is called once.
  readonly #going = new Set<string>();
  #isDone = false;
  #failure: DataError | undefined;

  /** `user`: who asked for the change; `undefined`: the server's own code. */
  constructor(server: Server, tables: Tables, files: FileContents, user?: unknown) {
    this.#server = server;
    this.#user = user;
    this.#files = files;
    this.tables = tables.copy();
    this.#evaluator = new Evaluator(server.domain, this.tables);
    this.#reader = new Reader(server, this.#evaluator);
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
    new UserRights(this.#server, this.#user, this.#evaluator, userId);

  /** A record after the user's change, as they see it. */
  async seen(entity: string, id: string, user: UserRights): Promise<RowValues> {
    const row = this.tables.get(entity, id);

    // A rule deleted it.
    if (row === undefined) {
      throw new DataError({ kind: 'notFound' });
    }

    return new Reader(this.#server, this.#evaluator, user).record(entity, row);
  }

  /** What the server's own code gets as `tx`. */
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
      run: change((action: Handler['action'], id: string, params?: RowValues) =>
        this.run(action, id, params, undefined, chain)
      ),
    } as unknown as AnyRecords;
  }

  /** A first record as it is given: no rule is called for it. Checked by `checkSeed()`, once all are there. */
  seed(entity: string, { id, ...given }: RowValues): void {
    const values = this.#filled(this.#fieldsOf(entity), this.#taken(this.#fieldsOf(entity), given, undefined, 'seed'));
    const row = this.#newRow(entity, values, typeof id === 'string' ? id : crypto.randomUUID());

    if (this.tables.get(entity, row.id) !== undefined) {
      throw new Error(`Two first records of "${entity}" have the id "${row.id}".`);
    }

    this.tables.put(entity, row);
  }

  checkSeed(entity: string): void {
    for (const row of this.tables.all(entity)) {
      this.#checkValues(entity, row);
      this.#checkOthers(entity, row, Object.keys(this.#fieldsOf(entity)), undefined);
    }
  }

  async create(entity: string, given: RowValues, user?: UserRights, chain: Chain = []): Promise<string> {
    const fields = this.#fieldsOf(entity);
    const named = this.#taken(fields, given, undefined, user);
    const row = this.#newRow(entity, this.#filled(fields, named), crypto.randomUUID());

    this.#checkValues(entity, row);
    this.tables.put(entity, row);
    this.#checkRights(entity, row, Object.keys(named), user);
    this.#checkOthers(entity, row, Object.keys(fields), user);
    this.#checkChoices(entity, row, Object.keys(fields));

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
    const row = this.#allowed(entity, id, user);

    if (version !== undefined && version !== row.version) {
      throw new DataError({ kind: 'conflict' });
    }

    // Before anything is compared: that a hidden value stays the same would tell it.
    if (Object.keys(given).some((name) => this.#isHidden(entity, row, name, user))) {
      throw new DataError({ kind: 'forbidden' });
    }

    const named = this.#taken(this.#fieldsOf(entity), given, row.values, user);
    const changed = Object.keys(named).filter((name) => !sameValue(row.values[name], named[name]));

    if (changed.length === 0) {
      return;
    }

    if (changed.some((name) => user?.mayChange(entity, row, name) === false)) {
      throw new DataError({ kind: 'forbidden' });
    }

    const before = await this.#before(entity, row);
    const { order } = this.#evaluator.entity(entity);
    const values = { ...row.values, ...named };
    const next = {
      ...row,
      version: crypto.randomUUID(),
      position: order !== undefined && changed.includes(order) ? this.#endOf(entity, values) : row.position,
      values,
    };

    this.#checkValues(entity, next);
    this.tables.put(entity, next);
    this.#checkRights(entity, next, changed, user);
    this.#checkOthers(entity, next, changed, user);
    this.#checkChoices(entity, next, changed);
    this.#noteDropped(entity, row, next);

    await this.#follow(['save'], entity, id, before, chain);
  }

  async remove(entity: string, ids: readonly string[], user?: UserRights, chain: Chain = []): Promise<void> {
    const start = [...new Set(ids)].map((id) => ({ entity, row: this.#allowed(entity, id, user) }));
    const told = new Set<string>();
    const keyOf = (each: { entity: string; row: Row }) => `${each.entity} ${each.row.id}`;

    let going = this.#goingWith(start);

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

      going = this.#goingWith(start);
    }

    const goes = new Set(going.map(keyOf));
    const pointers = going
      .flatMap(({ entity: target, row }) => this.#pointersTo(target, row.id).map((each) => ({ ...each, id: row.id })))
      .filter((each) => !goes.has(keyOf(each)));
    const inUse = pointers.find(({ field }) => field.onDelete !== 'clear');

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
      const row = this.tables.get(other, otherId);

      if (row !== undefined) {
        const value = row.values[name];

        this.tables.put(other, {
          ...row,
          version: crypto.randomUUID(),
          values: { ...row.values, [name]: Array.isArray(value) ? value.filter((each) => each !== id) : undefined },
        });
      }
    }

    for (const { entity: name, row } of going) {
      this.tables.delete(name, row.id);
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
      this.#allowed(entity, id, user);
    } else {
      await this.update(entity, id, to.changes, user, chain);
    }

    const row = this.tables.get(entity, id);
    const other = this.tables.get(entity, to.before ?? to.after);

    if (row === undefined || other === undefined || other.values[order] !== row.values[order]) {
      throw new DataError({ kind: 'notFound' });
    }

    if (other.id === row.id) {
      return;
    }

    const others = this.#siblingsOf(entity, row.values).filter((each) => each.id !== id);
    const index = others.findIndex((each) => each.id === other.id) + (to.before === undefined ? 1 : 0);

    // A place is no change of the record: its version stays, so nobody who edits it gets a conflict.
    for (const [position, each] of others.toSpliced(index, 0, row).entries()) {
      if (each.position !== position) {
        this.tables.put(entity, { ...each, position });
      }
    }
  }

  async run(
    { entity: { name: entity }, name }: Handler['action'],
    id: string,
    given: RowValues = {},
    user?: UserRights,
    chain: Chain = [],
  ): Promise<void> {
    const action = this.#server.domain.actions[entity]?.[name];
    const handler = this.#server.handlers.get(`${entity}.${name}`);

    if (action === undefined || handler === undefined) {
      throw new Error(`There is no action "${entity}.${name}".`);
    }

    const row = this.tables.get(entity, id);

    if (row === undefined || user?.reads(entity, row) === false) {
      throw new DataError({ kind: 'notFound' });
    }

    if (user?.may({ action: name }, entity, row) === false) {
      throw new DataError({ kind: 'forbidden' });
    }

    if (!new Reader(this.#server, this.#evaluator, user).isPossible(entity, row, name)) {
      throw new DataError({ kind: 'notPossible', code: 'state' });
    }

    const params = this.#filled(action.params, this.#taken(action.params, given, undefined, user));

    invalid(checkFields(action.params, params));
    invalid(this.#missing(action.params, params, Object.keys(params), user));

    await this.#call(`${entity}.${name}`, chain, handler.handle, {
      record: await this.#reader.record(entity, row),
      params,
    });
  }

  // The record, if the user may change it.
  #allowed(entity: string, id: string, user: UserRights | undefined): Row {
    const row = this.tables.get(entity, id);

    if (row === undefined || user?.reads(entity, row) === false) {
      throw new DataError({ kind: 'notFound' });
    }

    if (user?.may('write', entity, row) === false) {
      throw new DataError({ kind: 'forbidden' });
    }

    return row;
  }

  // Also as it is after the change: nobody moves a record to where they may not write.
  #checkRights(entity: string, row: Row, named: readonly string[], user: UserRights | undefined): void {
    if (
      user !== undefined
      && !(user.may('write', entity, row) && named.every((name) => user.mayChange(entity, row, name)))
    ) {
      throw new DataError({ kind: 'forbidden' });
    }
  }

  #isHidden(entity: string, row: Row, name: string, user: UserRights | undefined): boolean {
    return this.#fieldsOf(entity)[name]?.restricted === true && user?.sees(entity, row, name) === false;
  }

  // The values that were given, read and with the files' own data. An emptied one is among them.
  #taken(
    fields: Fields,
    given: RowValues,
    before: RowValues | undefined,
    by: UserRights | 'seed' | undefined,
  ): RowValues {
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
      problems.push(...this.#takeFiles(own, values, before ?? {}, by));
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
  #takeFiles(fields: Fields, values: RowValues, before: RowValues, user: UserRights | undefined): readonly Problem[] {
    const filesOf = (all: RowValues) =>
      [...leavesOf(fields, all)].filter(({ field }) => field.kind === 'file').map(({ path, value }) => ({
        path,
        value: value as Record<string, unknown>,
      }));
    const own = new Map(filesOf(before).map(({ value }) => [value['id'], value]));

    return filesOf(values).flatMap(({ path, value }) => {
      const id = String(value['id']);
      const known = own.get(id) ?? this.#files.staged(id, user?.userId);

      if (known === undefined) {
        return [{ field: path, code: 'file' }];
      }

      Object.assign(value, known, { name: value['name'] });
      this.keptFiles.add(id);

      return [];
    });
  }

  // All fields of a new record: what is not named has its default.
  #filled(fields: Fields, named: RowValues): RowValues {
    return Object.fromEntries(
      Object.entries(fields)
        .filter(([, { computed }]) => !computed)
        .map(([name, field]) => [
          name,
          Object.hasOwn(named, name) ? named[name] : readValue(field, field.default, name, []),
        ]),
    );
  }

  #newRow(entity: string, values: RowValues, id: string): Row {
    return { id, version: crypto.randomUUID(), position: this.#endOf(entity, values), values };
  }

  #siblingsOf(entity: string, values: RowValues): readonly Row[] {
    const { order } = this.#evaluator.entity(entity);
    const parent = order === undefined ? undefined : values[order];

    return order === undefined || typeof parent !== 'string'
      ? []
      : this.tables.pointingTo(entity, order, parent).toSorted((a, b) => a.position - b.position);
  }

  #endOf = (entity: string, values: RowValues): number => (this.#siblingsOf(entity, values).at(-1)?.position ?? -1) + 1;

  // Each field's own check, then those of several fields.
  #checkValues(entity: string, row: Row): void {
    const fields = this.#fieldsOf(entity);
    const skip = Object.keys(fields).filter((name) => fields[name]?.computed);
    const isRight = checkFields(fields, row.values, { skip }).length === 0;

    // The computed values only of a record that is right: a function of its start needs one.
    const values = isRight ? this.#evaluator.view(entity, row) : row.values;

    invalid(checkRecord(this.#server.domain, this.#evaluator.entity(entity), values, { skip }));
  }

  // What depends on the other records: that a relation's is there, and that a unique value is.
  #checkOthers(entity: string, row: Row, changed: readonly string[], user: UserRights | undefined): void {
    const fields = this.#fieldsOf(entity);
    const { link = [] } = this.#evaluator.entity(entity);
    const others = () => this.tables.all(entity).filter((each) => each.id !== row.id);
    const isTaken = (names: readonly string[]) =>
      others().some((each) => names.every((name) => sameValue(each.values[name], row.values[name])));

    invalid([
      ...this.#missing(fields, row.values, changed, user),
      ...changed
        .filter((name) => fields[name]?.unique && !isBlank(row.values[name]) && isTaken([name]))
        .map((field) => ({ field, code: 'unique' })),
      // A pair is there once.
      ...(changed.some((name) => link.includes(name)) && isTaken(link)
        ? [{ field: link.at(-1) ?? '', code: 'unique' }]
        : []),
    ]);
  }

  #missing(
    fields: Fields,
    values: RowValues,
    changed: readonly string[],
    user: UserRights | undefined,
  ): readonly Problem[] {
    return [...leavesOf(fields, values)].flatMap(({ path, field, value, top }) => {
      if (field.target === undefined || field.computed || !changed.includes(top)) {
        return [];
      }

      const other = this.tables.get(field.target, value);

      return other === undefined || user?.mayName(field.target, other) === false
        ? [{ field: path, code: 'notFound' }]
        : [];
    });
  }

  // Only where a value the choice depends on changes: an item whose presenter left the board can still be edited.
  #checkChoices(entity: string, row: Row, changed: readonly string[]): void {
    const choices = Object.entries(this.#server.domain.choices[entity] ?? {})
      .filter(([name, condition]) => [name, ...namesFrom(condition)].some((each) => changed.includes(each)));

    if (choices.length === 0) {
      return;
    }

    const others = this.#evaluator.without(entity, row.id);

    invalid(
      choices
        .filter(([name]) =>
          [row.values[name]].flat().some((id) => {
            const other = this.tables.get(this.#fieldsOf(entity)[name]?.target ?? '', id);

            return other !== undefined && !others.mayPointTo(entity, row, name, other);
          })
        )
        .map(([field]) => ({ field, code: 'choice' })),
    );
  }

  // Those that go with the given ones, by `cascade`.
  #goingWith(start: readonly { entity: string; row: Row }[]): readonly { entity: string; row: Row }[] {
    const all = new Map<string, { entity: string; row: Row }>();
    const add = (entity: string, id: string) => {
      const row = this.tables.get(entity, id);
      const key = `${entity} ${id}`;

      if (row !== undefined && !all.has(key)) {
        all.set(key, { entity, row });

        for (const each of this.#pointersTo(entity, id)) {
          if (each.field.onDelete === 'cascade') {
            add(each.entity, each.row.id);
          }
        }
      }
    };

    for (const { entity, row } of start) {
      add(entity, row.id);
    }

    return [...all.values()];
  }

  // Within a group, a list or a state a relation holds the other record, whatever its `onDelete`.
  #pointersTo(target: string, id: string): readonly Pointer[] {
    return Object.values(this.#server.domain.model.entities).flatMap(({ name: entity, fields }) =>
      Object.entries(fields as Fields).flatMap(([name, field]): readonly Pointer[] => {
        if (field.computed) {
          return [];
        }

        if (field.target !== undefined) {
          return field.target === target
            ? this.tables.pointingTo(entity, name, id).map((row) => ({ entity, row, name, field }))
            : [];
        }

        return field.fields === undefined && field.states === undefined ? [] : this.tables.all(entity)
          .filter((row) =>
            [...leavesOf({ [name]: field }, row.values)].some((leaf) =>
              leaf.field.target === target && leaf.value === id
            )
          )
          .map((row) => ({ entity, row, name, field: { ...field, onDelete: 'restrict' } }));
      })
    );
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
    this.#server.rules.filter((each) => each.entity === entity && kinds.includes(each.kind));

  // The record before a change, where a rule asks for it.
  async #before(entity: string, row: Row): Promise<RowValues | undefined> {
    return this.#rulesOf(['save'], entity).length === 0 ? undefined : this.#reader.record(entity, row);
  }

  async #follow(
    kinds: readonly Rule['kind'][],
    entity: string,
    id: string,
    before: RowValues | undefined,
    chain: Chain,
  ): Promise<void> {
    for (const { kind, run } of this.#rulesOf(kinds, entity)) {
      const row = this.tables.get(entity, id);

      // A rule before deleted it.
      if (row === undefined) {
        return;
      }

      await this.#call(`${kind} ${entity}`, chain, run, { record: await this.#reader.record(entity, row), before });
    }
  }

  async #call(name: string, chain: Chain, run: (data: never) => unknown, data: object): Promise<void> {
    const next = [...chain, name];

    if (next.length > MAX_CHAIN) {
      throw new Error(`The rules call each other without end: ${next.slice(-6).join(' → ')}.`);
    }

    const reject = (field: string, code: string, params?: RowValues) =>
      invalid([{ field, code, ...(params === undefined ? {} : { params }) }]);

    await run({ ...data, user: this.#user, tx: this.records(next), reject } as never);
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

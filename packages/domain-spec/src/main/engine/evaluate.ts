import type { AnyEntity, AnyWhere, Condition, DomainData, FieldData, Fields, FormulaData, Ref } from '../api/index.js';
import { compareValues, isBlank, isPlain, sameValue } from '../reading/compare.js';
import { targetOf } from '../reading/fields.js';
import { fieldAt, isQueryable, orderOf, partsOf } from '../reading/paths.js';
import { everyOf, filterBy, mapAll, someOf } from './each.js';
import { fitsValue } from './fits.js';
import type { Row, Rows, RowValues } from './rows.js';

export type { Order, Refs, Viewer };
export { Evaluator, HIDDEN };

/** The value of a field the viewer may not see: it is neither there nor empty. */
const HIDDEN = Symbol('hidden');

/** Who asks; without one, the engine's own code, which sees everything. */
type Viewer = {
  /** Whether they may read a record. */
  reads(entity: string, row: Row): Promise<boolean>;
  /** Whether they may see a field of a record they read. */
  sees(entity: string, row: Row, field: string): Promise<boolean>;
  /** Whether they may see a field of a record that another one names. */
  seesRelated(entity: string, row: Row, field: string): Promise<boolean>;
};

type RecordRef = { readonly entity: string; readonly row: Row };

/** What the references of a condition stand for. */
type Refs = { readonly own?: RecordRef; readonly from?: RecordRef; readonly given?: unknown };

type Order = readonly (readonly [path: string, direction: 'asc' | 'desc'])[];

const isRef = (value: unknown): value is Ref => isPlain(value) && typeof value['ref'] === 'string';

/** What the description says, worked out on the stored records: the computed values, conditions, orders. */
class Evaluator {
  readonly domain: DomainData;
  readonly rows: Rows;
  /** The values of `provided()` fields that were asked for, by the record's version. */
  readonly provided: Map<string, unknown>;
  // What is being computed, to find a value that needs itself.
  readonly #active: ReadonlySet<string>;

  constructor(
    domain: DomainData,
    rows: Rows,
    provided = new Map<string, unknown>(),
    active: ReadonlySet<string> = new Set(),
  ) {
    this.domain = domain;
    this.rows = rows;
    this.provided = provided;
    this.#active = active;
  }

  entity(name: string): AnyEntity {
    const entity = this.domain.model.entities[name];

    if (entity === undefined) {
      throw new Error(`The entity "${name}" is not in the model.`);
    }

    return entity;
  }

  /** The value of a field, or `HIDDEN`. */
  async valueOf(entity: string, row: Row, name: string, viewer?: Viewer): Promise<unknown> {
    if (name === 'id' || name === 'version') {
      return row[name];
    }

    const field = fieldAt(this.domain.model, entity, name);

    if (field.restricted && viewer !== undefined && !(await viewer.sees(entity, row, name))) {
      return HIDDEN;
    }

    return field.computed ? this.#compute(entity, row, name, viewer) : row.values[name];
  }

  /** The value at a path, or `HIDDEN`; of several related records, all of theirs. */
  async valueAt(entity: string, row: Row, path: string, viewer?: Viewer): Promise<unknown> {
    const [name, rest] = partsOf(path);
    const value = await this.valueOf(entity, row, name, viewer);

    if (rest === '' || value === HIDDEN || value === undefined) {
      return value;
    }

    const target = targetOf(fieldAt(this.domain.model, entity, name));

    if (target === undefined) {
      return (value as RowValues)[rest];
    }

    const related = async (id: unknown) => {
      const other = await this.rows.get(target, id);

      if (other === undefined) {
        return undefined;
      }

      return viewer !== undefined && !(await viewer.seesRelated(target, other, partsOf(rest)[0]))
        ? HIDDEN
        : this.valueAt(target, other, rest, viewer);
    };

    if (!Array.isArray(value)) {
      return related(value);
    }

    const all: unknown[] = [];

    for (const id of value) {
      all.push(await related(id));
    }

    return all.flat().filter((each) => each !== HIDDEN && each !== undefined);
  }

  /**
   * A record's fields as an object, each value worked out. A hidden one is not there; one that
   * could not be worked out throws when it is read, and so does a provided one that was not asked
   * for. What a function makes of the others is made when it is read.
   */
  async view(entity: string, row: Row, viewer?: Viewer, leftOut: readonly string[] = []): Promise<RowValues> {
    const fields = this.entity(entity).fields as Fields;
    const hidden: string[] = [];
    const view = { id: row.id, version: row.version, hidden };
    const computing = new Set<string>();

    for (const name of Object.keys(fields).filter((each) => !leftOut.includes(each))) {
      const field = fields[name] as FieldData;
      const formula = field.computed ? this.domain.formulas[entity]?.[name] : undefined;
      let read: () => unknown;

      if (formula?.kind === 'derived' || formula?.kind === 'provided') {
        const isHidden = field.restricted && viewer !== undefined && !(await viewer.sees(entity, row, name));

        read = isHidden
          ? () => undefined
          : formula.kind === 'provided'
          ? () => this.#provided(entity, row, name)
          : () => {
            if (computing.has(name) || this.#active.has(keyOf(entity, name, row))) {
              throw new Error(`"${entity}.${name}" is computed from itself.`);
            }

            computing.add(name);

            try {
              return formula.compute(view as never);
            } finally {
              computing.delete(name);
            }
          };

        if (isHidden) {
          hidden.push(name);
        }
      } else {
        try {
          const value = await this.valueOf(entity, row, name, viewer);

          read = () => (value === HIDDEN ? undefined : value);

          if (value === HIDDEN) {
            hidden.push(name);
          }
        } catch (error) {
          read = () => {
            throw error;
          };
        }
      }

      Object.defineProperty(view, name, { enumerable: true, get: read });
    }

    return view;
  }

  providedKey = (entity: string, { id, version }: Row, name: string) => `${entity} ${id} ${version} ${name}`;

  #provided(entity: string, row: Row, name: string): unknown {
    const key = this.providedKey(entity, row, name);

    if (!this.provided.has(key)) {
      throw new Error(`"${entity}.${name}" is provided when its record is read: nothing else can be made of it.`);
    }

    return this.provided.get(key);
  }

  async #compute(entity: string, row: Row, name: string, viewer: Viewer | undefined): Promise<unknown> {
    const formula = this.domain.formulas[entity]?.[name];
    const key = keyOf(entity, name, row);

    if (formula === undefined) {
      throw new Error(`"${entity}.${name}" has no formula.`);
    }

    if (this.#active.has(key)) {
      throw new Error(`"${entity}.${name}" is computed from itself.`);
    }

    // What is asked at the same time has its own way here: each knows only what it computes itself.
    const inner = new Evaluator(this.domain, this.rows, this.provided, new Set([...this.#active, key]));

    return inner.#valueOfFormula(entity, row, name, formula, viewer);
  }

  async #valueOfFormula(
    entity: string,
    row: Row,
    name: string,
    formula: FormulaData,
    viewer: Viewer | undefined,
  ): Promise<unknown> {
    switch (formula.kind) {
      case 'derived':
        return formula.compute(await this.#viewFor(entity, row, name, viewer) as never);

      case 'provided':
        return this.#provided(entity, row, name);

      case 'through':
        return this.#through(entity, row, formula.path, viewer);

      default:
        return this.#ofOthers(row, formula);
    }
  }

  // The record for a function that makes one of its values: without that value.
  async #viewFor(entity: string, row: Row, name: string, viewer: Viewer | undefined): Promise<RowValues> {
    const view = await this.view(entity, row, viewer, [name]);

    return Object.defineProperty(view, name, {
      enumerable: true,
      get: () => {
        throw new Error(`"${entity}.${name}" is computed from itself.`);
      },
    });
  }

  // The mark of a restricted field is the computed one's. Only what a function makes of the other record is by what the
  // viewer sees of it.
  async #through(entity: string, row: Row, path: string, viewer: Viewer | undefined): Promise<unknown> {
    const value = await this.valueAt(entity, row, path, isQueryable(this.domain, entity, path) ? undefined : viewer);

    return value === HIDDEN ? undefined : value;
  }

  async #ofOthers(
    row: Row,
    formula: Exclude<FormulaData, { kind: 'derived' | 'provided' | 'through' }>,
  ): Promise<unknown> {
    const { entity, by, where } = formula;
    const all = await this.rows.pointingTo(entity, by, row.id);
    const rows = where === undefined
      ? all
      : await filterBy(all, (each) => this.holds(where, { entity, row: each }, {}));

    if (formula.kind === 'count') {
      return rows.length;
    }

    const field = fieldAt(this.domain.model, entity, formula.of);
    const ordered = formula.kind === 'first' || formula.kind === 'collect' ? await this.sorted(entity, rows) : rows;
    const values = (await mapAll(ordered, (each) => this.valueOf(entity, each, formula.of)))
      .filter((value) => !isBlank(value));

    switch (formula.kind) {
      case 'sum':
        return values.reduce<number>((sum, each) => sum + Number(each), 0);

      case 'collect':
        return values.flat().filter((each, index, list) => list.findIndex((other) => sameValue(each, other)) === index);

      case 'first':
        return values[0];

      case 'min':
      case 'max': {
        const [first] = values.toSorted((a, b) => compareValues(field, a, b) * (formula.kind === 'min' ? 1 : -1));

        return first;
      }
    }
  }

  /** Whether all conditions hold for a record. What the viewer may not see fits none. */
  matches(entity: string, row: Row, where: AnyWhere, viewer?: Viewer, refs: Refs = {}): Promise<boolean> {
    return everyOf(Object.entries(where), async ([path, given]) => {
      const wanted = isRef(given) ? await this.#resolve(given, refs) : given;

      if (given === undefined) {
        throw new Error(`The condition on "${path}" is undefined. An empty field is \`{ empty: true }\`.`);
      }

      if (isPlain(wanted) && Object.values(wanted).some((each) => isRef(each) && each.ref !== 'today')) {
        throw new Error(`The condition on "${path}": a reference is all that is asked of a field, but \`today\`.`);
      }

      const value = await this.valueAt(entity, row, path, viewer);

      // A reference to an empty field finds nothing.
      return value !== HIDDEN && !isBlank(wanted)
        && fitsValue(fieldAt(this.domain.model, entity, path), value, wanted, this.#compare);
    });
  }

  async #resolve({ ref, path }: Ref, refs: Refs): Promise<unknown> {
    if (ref === 'today') {
      return this.domain.today();
    }

    const record = ref === 'given' ? undefined : refs[ref];
    const value = ref === 'given' ? refs.given : record && await this.valueAt(record.entity, record.row, path ?? 'id');
    const plain = isPlain(value) && 'is' in value ? value['is'] : value;

    return Array.isArray(plain) && plain.length > 0 ? { in: plain } : plain;
  }

  // A value against a limit; against `today`, by the day it is of.
  #compare = (field: FieldData, value: unknown, limit: unknown): number => {
    if (!isRef(limit) || limit.ref !== 'today') {
      return compareValues(field, value, limit);
    }

    const day = this.#dayOf(value);

    if (day === undefined) {
      throw new Error('Only a day or a time is compared with `today`.');
    }

    return Temporal.PlainDate.compare(day, this.domain.today());
  };

  // The business's day a value is of.
  #dayOf(value: unknown): Temporal.PlainDate | undefined {
    if (value instanceof Temporal.PlainDate) {
      return value;
    }

    if (value instanceof Temporal.PlainDateTime) {
      return value.toPlainDate();
    }

    if (value instanceof Temporal.ZonedDateTime) {
      return value.withTimeZone(this.domain.timeZone).toPlainDate();
    }

    return value instanceof Temporal.Instant
      ? value.toZonedDateTimeISO(this.domain.timeZone).toPlainDate()
      : undefined;
  }

  /**
   * Whether a condition holds for a record. What it asks of the record itself is by what the viewer
   * sees; another record (`exists`) is the app's matter, not a user's: all of them count.
   */
  async holds(condition: Condition, record: RecordRef, refs: Refs, viewer?: Viewer): Promise<boolean> {
    const all = { own: record, ...refs };

    switch (condition.kind) {
      case 'where':
        return this.matches(record.entity, record.row, condition.where, viewer, all);

      case 'exists':
        return someOf(
          await this.#candidates(condition.entity, condition.where, all),
          (row) => this.matches(condition.entity, row, condition.where, undefined, all),
        );

      case 'not':
        return !(await this.holds(condition.condition, record, refs, viewer));

      case 'and':
        return everyOf(condition.conditions, (each) => this.holds(each, record, refs, viewer));

      case 'or':
        return someOf(condition.conditions, (each) => this.holds(each, record, refs, viewer));
    }
  }

  /** Whether a relation of a record may point to another one, by the description's `choicesOf`. */
  async mayPointTo(entity: string, row: Row, name: string, other: Row): Promise<boolean> {
    const condition = this.domain.choices[entity]?.[name];
    const target = targetOf(fieldAt(this.domain.model, entity, name)) ?? '';

    return condition === undefined || this.holds(condition, { entity: target, row: other }, { from: { entity, row } });
  }

  /** The same records but one. */
  without(entity: string, id: string): Evaluator {
    return new Evaluator(this.domain, this.rows.without(entity, id));
  }

  // By a relation among the conditions, not each record there is.
  async #candidates(entity: string, where: AnyWhere, refs: Refs): Promise<readonly Row[]> {
    for (const [name, given] of Object.entries(where)) {
      const field = (this.entity(entity).fields as Fields)[name];
      const wanted = isRef(given) ? await this.#resolve(given, refs) : given;

      if (field?.kind === 'belongsTo' && !field.computed && typeof wanted === 'string') {
        return this.rows.pointingTo(entity, name, wanted);
      }
    }

    return this.rows.all(entity);
  }

  /** Sorted by paths; what is equal, and all without an order given, in the records' own order. */
  async sorted(entity: string, rows: readonly Row[], order?: Order, viewer?: Viewer): Promise<readonly Row[]> {
    const { sort } = this.entity(entity);
    const paths = (order === undefined || order.length === 0 ? orderOf(sort) : order).map(([path, direction]) => {
      this.checkQueryable(entity, path);

      return { path, field: fieldAt(this.domain.model, entity, path), sign: direction === 'desc' ? -1 : 1 };
    });
    const keyed = await mapAll(rows, async (row) => {
      const keys: unknown[] = [];

      for (const { path } of paths) {
        const value = await this.valueAt(entity, row, path, viewer);

        keys.push(value === HIDDEN ? undefined : value);
      }

      return { row, keys };
    });

    return keyed
      .toSorted((a, b) => {
        for (const [index, { field, sign }] of paths.entries()) {
          const [x, y] = [a.keys[index], b.keys[index]];
          const compared = compareValues(field, x, y);

          if (compared !== 0) {
            // An empty value is last in both directions.
            return isBlank(x) || isBlank(y) ? compared : compared * sign;
          }
        }

        // A record without a parent's order has the first place: as it was created.
        return a.row.position - b.row.position;
      })
      .map(({ row }) => row);
  }

  checkQueryable(entity: string, path: string): void {
    if (!isQueryable(this.domain, entity, path)) {
      throw new Error(`"${entity}.${path}" is worked out by a function: nothing is sorted or filtered by it.`);
    }
  }
}

const keyOf = (entity: string, name: string, row: Row) => `${entity}.${name} ${row.id}`;

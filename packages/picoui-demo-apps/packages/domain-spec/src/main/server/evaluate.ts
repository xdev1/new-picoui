import type { AnyEntity, AnyWhere, Condition, DomainData, FieldData, Fields, FormulaData, Ref } from '../api/index.js';
import { compareValues, isBlank, isPlain, sameValue } from '../reading/compare.js';
import { fieldAt, isQueryable, partsOf } from '../reading/paths.js';
import type { Row, RowValues, Tables } from './tables.js';

export type { Order, Refs, Viewer };
export { Evaluator, HIDDEN };

/** The value of a field the viewer may not see: it is neither there nor empty. */
const HIDDEN = Symbol('hidden');

/** Who asks; without one, the server's own code, which sees everything. */
type Viewer = {
  /** Whether they may read a record. */
  reads(entity: string, row: Row): boolean;
  /** Whether they may see a field of a record they read. */
  sees(entity: string, row: Row, field: string): boolean;
  /** Whether they may see a field of a record that another one names. */
  seesRelated(entity: string, row: Row, field: string): boolean;
};

type RecordRef = { readonly entity: string; readonly row: Row };

/** What the references of a condition stand for. */
type Refs = { readonly own?: RecordRef; readonly from?: RecordRef; readonly given?: unknown };

type Order = readonly (readonly [path: string, direction: 'asc' | 'desc'])[];

type Limits = {
  readonly empty?: boolean;
  readonly in?: readonly unknown[];
  readonly not?: unknown;
  readonly contains?: string;
  readonly min?: unknown;
  readonly max?: unknown;
  readonly from?: 'today';
};

const limitNames = ['empty', 'in', 'not', 'contains', 'min', 'max', 'from'];

const isRef = (value: unknown): value is Ref => isPlain(value) && typeof value['ref'] === 'string';

/** What the description says, worked out on the stored records: the computed values, conditions, orders. */
class Evaluator {
  readonly domain: DomainData;
  readonly tables: Tables;
  /** The values of `provided()` fields that were asked for, by the record's version. */
  readonly provided = new Map<string, unknown>();
  // What is being computed, to find a value that needs itself.
  readonly #active = new Set<string>();

  constructor(domain: DomainData, tables: Tables) {
    this.domain = domain;
    this.tables = tables;
  }

  entity(name: string): AnyEntity {
    const entity = this.domain.model.entities[name];

    if (entity === undefined) {
      throw new Error(`The entity "${name}" is not in the model.`);
    }

    return entity;
  }

  /** The value of a field, or `HIDDEN`. */
  valueOf(entity: string, row: Row, name: string, viewer?: Viewer): unknown {
    if (name === 'id' || name === 'version') {
      return row[name];
    }

    const field = fieldAt(this.domain.model, entity, name);

    if (field.restricted && viewer?.sees(entity, row, name) === false) {
      return HIDDEN;
    }

    return field.computed ? this.#compute(entity, row, name, viewer) : row.values[name];
  }

  /** The value at a path, or `HIDDEN`; of several related records, all of theirs. */
  valueAt(entity: string, row: Row, path: string, viewer?: Viewer): unknown {
    const [name, rest] = partsOf(path);
    const value = this.valueOf(entity, row, name, viewer);

    if (rest === '' || value === HIDDEN || value === undefined) {
      return value;
    }

    const { target } = fieldAt(this.domain.model, entity, name);

    if (target === undefined) {
      return (value as RowValues)[rest];
    }

    const related = (id: unknown) => {
      const other = this.tables.get(target, id);

      if (other === undefined) {
        return undefined;
      }

      return viewer?.seesRelated(target, other, partsOf(rest)[0]) === false
        ? HIDDEN
        : this.valueAt(target, other, rest, viewer);
    };

    if (!Array.isArray(value)) {
      return related(value);
    }

    return value.map(related).flat().filter((each) => each !== HIDDEN && each !== undefined);
  }

  /** A record's fields as an object that works each value out when it is read. A hidden one is not there. */
  view(entity: string, row: Row, viewer?: Viewer, leftOut: readonly string[] = []): RowValues {
    const names = Object.keys(this.entity(entity).fields as Fields).filter((name) => !leftOut.includes(name));
    const isHidden = (name: string) => viewer !== undefined && this.valueOf(entity, row, name, viewer) === HIDDEN;
    const restricted = names.filter((name) => (this.entity(entity).fields as Fields)[name]?.restricted);
    const view = { id: row.id, version: row.version, hidden: restricted.filter(isHidden) };

    for (const name of names) {
      Object.defineProperty(view, name, {
        enumerable: true,
        get: () => {
          const value = this.valueOf(entity, row, name, viewer);

          return value === HIDDEN ? undefined : value;
        },
      });
    }

    return view;
  }

  providedKey = (entity: string, { id, version }: Row, name: string) => `${entity} ${id} ${version} ${name}`;

  #compute(entity: string, row: Row, name: string, viewer: Viewer | undefined): unknown {
    const formula = this.domain.formulas[entity]?.[name];
    const key = `${entity}.${name} ${row.id}`;

    if (formula === undefined) {
      throw new Error(`"${entity}.${name}" has no formula.`);
    }

    if (this.#active.has(key)) {
      throw new Error(`"${entity}.${name}" is computed from itself.`);
    }

    this.#active.add(key);

    try {
      return this.#valueOfFormula(entity, row, name, formula, viewer);
    } finally {
      this.#active.delete(key);
    }
  }

  #valueOfFormula(entity: string, row: Row, name: string, formula: FormulaData, viewer: Viewer | undefined): unknown {
    switch (formula.kind) {
      case 'derived':
        return formula.compute(this.view(entity, row, viewer) as never);

      case 'provided': {
        const key = this.providedKey(entity, row, name);

        if (!this.provided.has(key)) {
          throw new Error(`"${entity}.${name}" is provided when its record is read: nothing else can be made of it.`);
        }

        return this.provided.get(key);
      }

      case 'through':
        return this.#through(entity, row, formula.path, viewer);

      default:
        return this.#ofOthers(row, formula);
    }
  }

  // The mark of a restricted field is the computed one's. Only what a function makes of the other record is by what the
  // viewer sees of it.
  #through(entity: string, row: Row, path: string, viewer: Viewer | undefined): unknown {
    const value = this.valueAt(entity, row, path, isQueryable(this.domain, entity, path) ? undefined : viewer);

    return value === HIDDEN ? undefined : value;
  }

  #ofOthers(row: Row, formula: Exclude<FormulaData, { kind: 'derived' | 'provided' | 'through' }>): unknown {
    const { entity, by, where } = formula;
    const all = this.tables.pointingTo(entity, by, row.id);
    const rows = where === undefined ? all : all.filter((each) => this.matches(entity, each, where));

    if (formula.kind === 'count') {
      return rows.length;
    }

    const field = fieldAt(this.domain.model, entity, formula.of);
    const ordered = formula.kind === 'first' || formula.kind === 'collect' ? this.sorted(entity, rows) : rows;
    const values = ordered.flatMap((each) => {
      const value = this.valueOf(entity, each, formula.of);

      return isBlank(value) ? [] : [value];
    });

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
  matches(entity: string, row: Row, where: AnyWhere, viewer?: Viewer, refs: Refs = {}): boolean {
    return Object.entries(where).every(([path, given]) => {
      const wanted = isRef(given) ? this.#resolve(given, refs) : given;

      if (given === undefined) {
        throw new Error(`The condition on "${path}" is undefined. An empty field is \`{ empty: true }\`.`);
      }

      const value = this.valueAt(entity, row, path, viewer);

      // A reference to an empty field finds nothing.
      return value !== HIDDEN && !isBlank(wanted)
        && this.#fits(fieldAt(this.domain.model, entity, path), value, wanted);
    });
  }

  #resolve({ ref, path }: Ref, refs: Refs): unknown {
    const record = ref === 'given' ? undefined : refs[ref];
    const value = ref === 'given' ? refs.given : record && this.valueAt(record.entity, record.row, path ?? 'id');
    const plain = isPlain(value) && 'is' in value ? value['is'] : value;

    return Array.isArray(plain) && plain.length > 0 ? { in: plain } : plain;
  }

  #fits(field: FieldData, value: unknown, wanted: unknown): boolean {
    const values = (Array.isArray(value) ? value : [value])
      .filter((each) => !isBlank(each))
      .map((each) => (isPlain(each) && 'is' in each ? each['is'] : each));

    if (!isPlain(wanted)) {
      return values.some((each) => sameValue(each, wanted));
    }

    const unknown = Object.keys(wanted).find((name) => !limitNames.includes(name));

    if (unknown !== undefined) {
      throw new Error(`There is no condition "${unknown}".`);
    }

    const { empty, in: among, not, contains, min, max, from } = wanted as Limits;

    if (empty !== undefined) {
      return empty === (values.length === 0);
    }

    if (not !== undefined) {
      return !values.some((each) => sameValue(each, not));
    }

    return values.some((each) =>
      (among === undefined || among.some((one) => sameValue(each, one)))
      && (contains === undefined || String(each).toLowerCase().includes(contains.toLowerCase()))
      && (min === undefined || compareValues(field, each, min) >= 0)
      && (max === undefined || compareValues(field, each, max) <= 0)
      && (from === undefined || this.#isFromToday(each))
    );
  }

  #isFromToday(value: unknown): boolean {
    const day = value instanceof Temporal.PlainDateTime ? value.toPlainDate() : value;

    return day instanceof Temporal.PlainDate && Temporal.PlainDate.compare(day, this.domain.today()) >= 0;
  }

  /** Whether a described condition holds for a record. It sees everything: it is the app's, not a user's. */
  holds(condition: Condition, record: RecordRef, refs: Refs): boolean {
    const all = { own: record, ...refs };

    switch (condition.kind) {
      case 'where':
        return this.matches(record.entity, record.row, condition.where, undefined, all);

      case 'exists':
        return this.#candidates(condition.entity, condition.where, all).some((row) =>
          this.matches(condition.entity, row, condition.where, undefined, all)
        );

      case 'not':
        return !this.holds(condition.condition, record, refs);

      case 'and':
        return condition.conditions.every((each) => this.holds(each, record, refs));

      case 'or':
        return condition.conditions.some((each) => this.holds(each, record, refs));
    }
  }

  /** Whether a relation of a record may point to another one, by the description's `choicesOf`. */
  mayPointTo(entity: string, row: Row, name: string, other: Row): boolean {
    const condition = this.domain.choices[entity]?.[name];
    const { target = '' } = fieldAt(this.domain.model, entity, name);

    return condition === undefined || this.holds(condition, { entity: target, row: other }, { from: { entity, row } });
  }

  /** The same records but one. */
  without(entity: string, id: string): Evaluator {
    const tables = this.tables.copy();

    tables.delete(entity, id);

    return new Evaluator(this.domain, tables);
  }

  // By a relation among the conditions, not each record there is.
  #candidates(entity: string, where: AnyWhere, refs: Refs): readonly Row[] {
    for (const [name, given] of Object.entries(where)) {
      const field = (this.entity(entity).fields as Fields)[name];
      const wanted = isRef(given) ? this.#resolve(given, refs) : given;

      if (field?.target !== undefined && !field.computed && typeof wanted === 'string') {
        return this.tables.pointingTo(entity, name, wanted);
      }
    }

    return this.tables.all(entity);
  }

  /** Sorted by paths; what is equal, and all without an order given, in the records' own order. */
  sorted(entity: string, rows: readonly Row[], order?: Order, viewer?: Viewer): readonly Row[] {
    const { order: parent, sort } = this.entity(entity);
    const paths = (order ?? (sort === undefined ? [] : [[sort, 'asc'] as const])).map(([path, direction]) => {
      this.checkQueryable(entity, path);

      return { path, field: fieldAt(this.domain.model, entity, path), sign: direction === 'desc' ? -1 : 1 };
    });

    const keyed = rows.map((row) => ({
      row,
      keys: paths.map(({ path }) => {
        const value = this.valueAt(entity, row, path, viewer);

        return value === HIDDEN ? undefined : value;
      }),
    }));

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

        return parent === undefined ? 0 : a.row.position - b.row.position;
      })
      .map(({ row }) => row);
  }

  checkQueryable(entity: string, path: string): void {
    if (!isQueryable(this.domain, entity, path)) {
      throw new Error(`"${entity}.${path}" is worked out by a function: nothing is sorted or filtered by it.`);
    }
  }
}

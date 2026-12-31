import type { DomainData, DomainEntity, FieldData, Fields } from 'domain-spec/reading';
import { fieldAt, isQueryable, partsOf, targetOf } from 'domain-spec/reading';

import type { ChoiceLook } from '../value/value-text.js';

export type { ColumnSpec, Needs, RecordRow, TableColumnView };
export { columnsOf, needsOf, valuesAt };

/** A record as a table's row. */
type RecordRow = Readonly<Record<string, unknown>> & {
  readonly id: string;
  readonly related: Readonly<Record<string, unknown>>;
  readonly hidden: readonly string[];
  readonly can: Readonly<Record<string, unknown>> & { readonly update: boolean; readonly remove: boolean };
};

/** The fields of the related records a query brings along. */
type Needs = Readonly<Record<string, readonly string[]>>;

/** A column as the app writes it, without its types. */
type TableColumnView = ChoiceLook & {
  readonly label: string;
  readonly render?: (record: never) => unknown;
  readonly include?: Needs;
  readonly hidden?: boolean;
};

type ColumnSpec = TableColumnView & {
  readonly path: string;
  readonly field: FieldData;
  /** The relation whose record has the field. */
  readonly relation?: string;
  /** The field's name in that record. */
  readonly name: string;
  /** Whether the server can sort and filter by it. */
  readonly isQueryable: boolean;
};

const whole = new Set(['group', 'list', 'file', 'password']);

/** The columns with their fields; a path that has no value of its own is an error. */
function columnsOf(
  domain: DomainData,
  entity: DomainEntity,
  views: Readonly<Record<string, string | TableColumnView>>,
): readonly ColumnSpec[] {
  return Object.entries(views).map(([path, view]) => {
    const field = fieldAt(domain.model, entity.name, path);
    const [first, rest] = partsOf(path);
    const isRelation = targetOf((entity.fields as Fields)[first]) !== undefined;

    if (targetOf(field) !== undefined || whole.has(field.kind)) {
      throw new Error(`app-kit: "${path}" of "${entity.name}" is no column; name a field of it ("${path}.name").`);
    }

    return {
      ...(typeof view === 'string' ? { label: view } : view),
      path,
      field,
      ...(isRelation ? { relation: first, name: rest } : { name: path }),
      isQueryable: isQueryable(domain, entity.name, path),
    };
  });
}

/** What a query brings along for the columns, and what the app's own functions read. */
function needsOf(columns: readonly ColumnSpec[], include: Needs = {}): Needs {
  const needs: Record<string, Set<string>> = {};

  const add = (relation: string, names: readonly string[]) => {
    needs[relation] = new Set([...(needs[relation] ?? []), ...names]);
  };

  for (const { relation, name, include: own = {} } of columns) {
    if (relation !== undefined) {
      add(relation, [partsOf(name)[0]]);
    }

    Object.entries(own).forEach(([each, names]) => add(each, names));
  }

  Object.entries(include).forEach(([each, names]) => add(each, names));

  return Object.fromEntries(Object.entries(needs).map(([relation, names]) => [relation, [...names].sort()]));
}

/** The values of a column in a record: one, or of several related records one each. */
function valuesAt({ relation, name, field }: ColumnSpec, record: RecordRow): readonly unknown[] {
  const sources = relation === undefined ? [record] : [record.related[relation] ?? []].flat();
  const [first, inner] = partsOf(name);

  return sources.map((source) => {
    const value = (source as Readonly<Record<string, unknown>>)[first];

    return inner === '' || field.kind === 'oneOf'
      ? value
      : (value as Readonly<Record<string, unknown>> | undefined)?.[inner];
  });
}

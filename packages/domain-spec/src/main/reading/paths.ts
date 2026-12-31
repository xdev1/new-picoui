import type { DomainData, FieldData, Fields, Model, Sort } from '../api/index.js';
import { fieldsOf, targetOf } from './fields.js';

export { fieldAt, isQueryable, orderOf, partsOf };

const idField: FieldData = Object.freeze({
  kind: 'text',
  required: true,
  computed: false,
  readOnly: true,
  unique: true,
  restricted: false,
});

/** The first name of a path, and the rest of it (`''`: none). */
function partsOf(path: string): readonly [string, string] {
  const dot = path.indexOf('.');

  return dot === -1 ? [path, ''] : [path.slice(0, dot), path.slice(dot + 1)];
}

const own = (fields: Fields, name: string) => (Object.hasOwn(fields, name) ? fields[name] : undefined);

// A field within a group, a file or a state.
const innerOf = (field: FieldData, name: string) =>
  (field.kind === 'oneOf' ? Object.values(field.states) : [fieldsOf(field) ?? {}])
    .map((fields) => own(fields, name))
    .find((each) => each !== undefined);

/** The field at a path (`title`, `address.city`, `board.name`); throws where there is none. */
function fieldAt({ entities }: Model, entity: string, path: string): FieldData {
  const [name, rest] = partsOf(path);
  const field = name === 'id' ? idField : own(entities[entity]?.fields as Fields | undefined ?? {}, name);

  const target = targetOf(field);

  const found = field === undefined || rest === ''
    ? field
    : target === undefined
    ? innerOf(field, rest)
    : fieldAt({ kind: 'model', entities }, target, rest);

  if (found === undefined) {
    throw new Error(`The entity "${entity}" has no field "${path}".`);
  }

  return found;
}

/** Whether a database can sort and filter by a path: not by what a function works out (`derived`, `provided`). */
function isQueryable(domain: Pick<DomainData, 'model' | 'formulas'>, entity: string, path: string): boolean {
  const [name, rest] = partsOf(path);
  const field = fieldAt(domain.model, entity, name);
  const formula = domain.formulas[entity]?.[name];

  // Also the field a path leads through.
  const isOwn = formula === undefined
    || (formula.kind === 'through'
      ? isQueryable(domain, entity, formula.path)
      : formula.kind !== 'derived' && formula.kind !== 'provided');

  const target = targetOf(field);

  return isOwn && (rest === '' || target === undefined || isQueryable(domain, target, rest));
}

/** A sort as it is read: each path with its direction, the first one first. */
function orderOf(sort: Sort | undefined): readonly (readonly [path: string, direction: 'asc' | 'desc'])[] {
  const entries = sort === undefined ? [] : typeof sort === 'string' ? [sort] : sort;

  return entries.map((each) => (typeof each === 'string' ? [each, 'asc'] : [each.by, each.direction]));
}

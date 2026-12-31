import type { DomainData, FieldData, Fields, Model } from '../api/index.js';

export { fieldAt, isQueryable, partsOf };

const idField: FieldData = Object.freeze({
  kind: 'text',
  required: true,
  computed: false,
  readOnly: true,
  unique: true,
  restricted: false,
  multiple: false,
});

/** The first name of a path, and the rest of it (`''`: none). */
function partsOf(path: string): readonly [string, string] {
  const dot = path.indexOf('.');

  return dot === -1 ? [path, ''] : [path.slice(0, dot), path.slice(dot + 1)];
}

const own = (fields: Fields, name: string) => (Object.hasOwn(fields, name) ? fields[name] : undefined);

// A field within a group, a file or a state.
const innerOf = ({ fields = {}, states = {} }: FieldData, name: string) =>
  own(fields, name) ?? Object.values(states).map((state) => own(state, name)).find((each) => each !== undefined);

/** The field at a path (`title`, `address.city`, `board.name`); throws where there is none. */
function fieldAt({ entities }: Model, entity: string, path: string): FieldData {
  const [name, rest] = partsOf(path);
  const field = name === 'id' ? idField : own(entities[entity]?.fields as Fields | undefined ?? {}, name);

  const found = field === undefined || rest === ''
    ? field
    : field.target === undefined
    ? innerOf(field, rest)
    : fieldAt({ kind: 'model', entities }, field.target, rest);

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

  return isOwn && (rest === '' || field.target === undefined || isQueryable(domain, field.target, rest));
}

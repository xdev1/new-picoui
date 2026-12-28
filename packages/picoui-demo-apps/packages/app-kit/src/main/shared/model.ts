import type { AnyEntity, AnyFieldSpec, DomainSpec, FieldMap } from '../api/index.js';

export type { Relation };
export { editableKeys, editedKeys, fieldAt, fieldPaths, groupTargetOf, isLink, ownFilterOf, relationsTo };

/** A relation field of an entity that points to another. */
type Relation = { readonly entity: AnyEntity; readonly field: string; readonly spec: AnyFieldSpec };

/** The relation fields of the domain's entities that point to an entity (the reverse side: its record page's tabs). */
function relationsTo(domain: DomainSpec, entity: AnyEntity): readonly Relation[] {
  return domain.entities.flatMap((other) =>
    Object.entries(other.fields).flatMap(([field, spec]) =>
      spec.kind === 'belongsTo' && !spec.computed && spec.target?.() === entity ? [{ entity: other, field, spec }] : []
    )
  );
}

/** The entity whose records are the groups of a list by a relation field. */
const groupTargetOf = (entity: AnyEntity, group: string | undefined): AnyEntity | undefined =>
  group === undefined ? undefined : entity.fields[group]?.target?.();

const isLink = (entity: AnyEntity) => entity.link !== undefined;

/** The names of the fields a form edits: none that is computed or read-only. */
const editedKeys = (fields: FieldMap): readonly string[] =>
  Object.entries(fields).flatMap(([key, field]) => (field.computed || field.readOnly ? [] : [key]));

/** The names of the fields that may change in a record that is there: a file's name; a link's own fields. */
function editableKeys(entity: AnyEntity): readonly string[] {
  return entity.file ? [entity.title] : editedKeys(entity.fields).filter((key) => !entity.link?.includes(key));
}

/** The field of a path (`address.city`: the group's field). */
function fieldAt(entity: AnyEntity, path: string): AnyFieldSpec | undefined {
  const [head = '', tail] = path.split('.', 2);
  const field = entity.fields[head];

  return tail === undefined ? field : field?.fields?.[tail];
}

/** A filter of the entity's own, besides its fields: its rule gets one value, that of its type. */
const ownFilterOf = (entity: AnyEntity, name: string): AnyFieldSpec | undefined =>
  Object.hasOwn(entity.filters, name) ? entity.filters[name] : undefined;

/** Every field's path, a group's fields as `group.field`. */
function fieldPaths(entity: AnyEntity): readonly string[] {
  return Object.entries(entity.fields).flatMap(([key, field]) =>
    field.kind === 'group' ? Object.keys(field.fields ?? {}).map((inner) => `${key}.${inner}`) : [key]
  );
}

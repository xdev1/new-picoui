import type { AnyEntity, AnyFieldSpec, AppSpec } from '../api/index.js';

export type { Relation };
export { entitiesOf, fieldAt, fieldPaths, isLink, relationsTo };

/** A relation field of an entity that points to another. */
type Relation = { readonly entity: AnyEntity; readonly field: string; readonly spec: AnyFieldSpec };

// Every entity the app's modules reach: their entities, the entities of their relations, actions and tabs.
const reached = new WeakMap<AppSpec, readonly AnyEntity[]>();

function entitiesOf(app: AppSpec): readonly AnyEntity[] {
  const known = reached.get(app);

  if (known !== undefined) {
    return known;
  }

  const found = new Map<string, AnyEntity>();

  const visit = (entity: AnyEntity) => {
    const seen = found.get(entity.name);

    if (seen !== undefined) {
      if (seen !== entity) {
        throw new Error(`Two entities are named "${entity.name}".`);
      }

      return;
    }

    found.set(entity.name, entity);

    for (const field of [...Object.values(entity.fields), ...Object.values(entity.filters)]) {
      const target = field.target?.();

      if (target !== undefined) {
        visit(target);
      }
    }
  };

  for (const module of Object.values(app.modules)) {
    if (module.kind === 'entity') {
      visit(module.entity);
      module.page.actions.forEach((action) => action.changes.forEach(visit));

      for (const tab of Object.values(module.page.tabs)) {
        if ('kind' in tab && tab.kind === 'list') {
          visit(tab.entity);
        }
      }
    }
  }

  const result = [...found.values()];

  reached.set(app, result);

  return result;
}

/** The relation fields of the app's entities that point to an entity (the reverse side: its record page's tabs). */
function relationsTo(app: AppSpec, entity: AnyEntity): readonly Relation[] {
  return entitiesOf(app).flatMap((other) =>
    Object.entries(other.fields).flatMap(([field, spec]) =>
      spec.kind === 'belongsTo' && !spec.computed && spec.target?.() === entity ? [{ entity: other, field, spec }] : []
    )
  );
}

const isLink = (entity: AnyEntity) => entity.link !== undefined;

/** The field of a path (`address.city`: the group's field). */
function fieldAt(entity: AnyEntity, path: string): AnyFieldSpec | undefined {
  const [head = '', tail] = path.split('.', 2);
  const field = entity.fields[head];

  return tail === undefined ? field : field?.fields?.[tail];
}

/** Every field's path, a group's fields as `group.field`. */
function fieldPaths(entity: AnyEntity): readonly string[] {
  return Object.entries(entity.fields).flatMap(([key, field]) =>
    field.kind === 'group' ? Object.keys(field.fields ?? {}).map((inner) => `${key}.${inner}`) : [key]
  );
}

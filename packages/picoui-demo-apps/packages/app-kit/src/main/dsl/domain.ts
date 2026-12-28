import type { AnyEntity, DomainSpec, EntityRules } from '../api/index.js';

export { defineDomain };

type DomainOptions = {
  /** The entities; those only a relation or a rule of these names are found by it. */
  readonly entities: readonly AnyEntity[];
  /**
   * The functions of the computed fields and of the entities' filters, what may be changed, and what a change brings
   * along (`computedValues()`, `entityFilters()`, `checkSave()`, `allowChanges()`, `onSave()`, `onRemove()`): written once, carried out by the adapter of whatever backend
   * the app runs on.
   */
  readonly rules?: readonly EntityRules[];
};

/**
 * The business of an app, without any view: its entities and its rules. Checks the definitions: names that are unique,
 * a title field that exists, a count by a field that points back.
 */
function defineDomain({ entities, rules = [] }: DomainOptions): DomainSpec {
  const all = reachedFrom([...entities, ...rules.map((rule) => rule.entity)]);

  all.forEach(check);

  return Object.freeze({ kind: 'domain', entities: all, rules });
}

// The entities, and every one their relations lead to.
function reachedFrom(entities: readonly AnyEntity[]): readonly AnyEntity[] {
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

  entities.forEach(visit);

  return [...found.values()];
}

function check(entity: AnyEntity): void {
  const fail = (text: string) => {
    throw new Error(`The entity "${entity.name}": ${text}`);
  };

  if (entity.link === undefined && !(entity.title in entity.fields)) {
    fail(`its title "${entity.title}" is no field.`);
  }

  for (const [key, field] of Object.entries(entity.fields)) {
    if (field.kind === 'count') {
      const other = field.target?.();

      if (other === undefined || field.via === undefined || other.fields[field.via]?.kind !== 'belongsTo') {
        fail(`the count "${key}" names no relation of the other entity ("${field.via}").`);
      }
    }
  }
}

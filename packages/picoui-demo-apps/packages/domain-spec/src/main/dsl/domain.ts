import type {
  Action,
  ActionKey,
  AnyAction,
  AnyEntity,
  CheckDefinition,
  ChoicesDefinition,
  Complete,
  Condition,
  Domain,
  DomainData,
  EntityMap,
  FieldName,
  Fields,
  FieldValue,
  FilterDefinition,
  FormulasDefinition,
  Model,
  NeedsFormulas,
  Path,
  Ref,
  SearchDefinition,
  SeenRecordOf,
} from '../api/index.js';
import { fieldAt, isQueryable } from '../reading/paths.js';

export { action, check, defineDomain, search };

// What a record's rights have besides the actions.
const reservedActions = ['create', 'update', 'remove', 'locked'];

/** The fields of an entity a typed text is looked for in, also those of related records. */
function search<M extends EntityMap, E extends AnyEntity>(
  _model: Model<M>,
  { name }: E,
  paths: readonly Path<M, E>[],
): SearchDefinition {
  return Object.freeze({ entity: name, paths });
}

/**
 * A check of several fields, asked only when all of them have a value. Its name is the key of its text, which shows at the
 * last one.
 */
function check<E extends AnyEntity, const K extends FieldName<E>>(
  { name: entity }: E,
  name: string,
  fields: readonly K[],
  test: (values: { readonly [P in K]: FieldValue<E['fields'][P]> }) => boolean,
): CheckDefinition {
  return Object.freeze({ entity, name, fields, test });
}

/** What is done with a record besides creating, changing and deleting it; a handler on the server carries it out. */
function action<E extends AnyEntity, const X extends string, P extends Fields = Readonly<Record<never, never>>>(
  entity: E,
  name: X,
  { params, when }: { params?: P; when?: (record: SeenRecordOf<E>) => boolean } = {},
): Action<E, X, P> {
  if (reservedActions.includes(name)) {
    throw new Error(`No action is named "${name}", as every record has that right.`);
  }

  return Object.freeze({
    kind: 'action',
    entity,
    name,
    params: params ?? {} as P,
    ...(when === undefined ? {} : { when }),
  });
}

type DomainOptions<
  M extends EntityMap,
  O extends readonly FormulasDefinition[],
  F extends readonly FilterDefinition[],
  A extends readonly AnyAction[],
> = {
  model: Model<M>;
  /** The business's: "today" is its day, for everybody. */
  timeZone: string;
  /** Those of every entity with computed fields. */
  formulas?: O & Complete<NeedsFormulas<M>, O[number]['entity'], 'no formulas for'>;
  search?: readonly SearchDefinition[];
  filters?: F;
  choices?: readonly ChoicesDefinition[];
  checks?: readonly CheckDefinition[];
  actions?: A;
};

/** The business of an app: its model and all that is beside it, in one place. */
function defineDomain<
  M extends EntityMap,
  const O extends readonly FormulasDefinition[] = readonly [],
  const F extends readonly FilterDefinition[] = readonly [],
  const A extends readonly AnyAction[] = readonly [],
>(
  options:
    & DomainOptions<M, O, F, A>
    & ([NeedsFormulas<M>] extends [never] ? unknown : { formulas: unknown }),
): Domain<M, F[number], ActionKey<A[number]>> {
  const { model, timeZone, formulas = [], search = [], filters = [], choices = [], checks = [], actions = [] } =
    options;
  const today = () => Temporal.Now.plainDateISO(timeZone);

  // An unknown time zone throws here, not at the first use.
  today();

  const known = (entity: string) => {
    if (!Object.hasOwn(model.entities, entity)) {
      throw new Error(`The entity "${entity}" is not in the model.`);
    }

    return entity;
  };

  const oncePerEntity = <T, V>(what: string, all: readonly T[], read: (each: T) => readonly [string, V]) =>
    record(
      what,
      all.map((each) => {
        const [entity, value] = read(each);

        return [known(entity), value];
      }),
    );

  const named = <T extends { readonly name: string }>(what: string, all: readonly T[], entityOf: (each: T) => string) =>
    Object.freeze(
      Object.fromEntries(
        [...Map.groupBy(all, (each) => known(entityOf(each)))].map(([entity, own]) => [
          entity,
          record(`${what} of "${entity}"`, own.map((each) => [each.name, each])),
        ]),
      ),
    );

  const allFormulas = oncePerEntity('formulas of', formulas as readonly FormulasDefinition[], (each) => [
    each.entity,
    each.formulas,
  ]);

  checkFormulas(model, allFormulas);

  const domain: Domain<M, F[number], ActionKey<A[number]>> = Object.freeze({
    kind: 'domain',
    model,
    // They are what the types say already: only the compiler knows them in their model.
    entities: model.entities as Domain<M, F[number], ActionKey<A[number]>>['entities'],
    timeZone,
    formulas: allFormulas,
    search: oncePerEntity('search of', search, (each) => [each.entity, each.paths]),
    filters: named('filter', filters, (each) => each.entity),
    choices: oncePerEntity('choices of', choices, (each) => [each.entity, each.choices]),
    checks: Object.fromEntries(Map.groupBy(checks, (each) => known(each.entity))),
    actions: named('action', actions as readonly AnyAction[], (each) => each.entity.name),
    today,
  });

  checkQueries(domain);

  return domain;
}

// By their names, each once.
function record<V>(what: string, entries: readonly (readonly [string, V])[]): Readonly<Record<string, V>> {
  const seen = new Set<string>();

  for (const [name] of entries) {
    if (seen.has(name)) {
      throw new Error(`There are two: ${what} "${name}".`);
    }

    seen.add(name);
  }

  return Object.freeze(Object.fromEntries(entries));
}

function checkFormulas({ entities }: Model, formulas: Readonly<Record<string, FormulasDefinition['formulas']>>): void {
  for (const { name, fields } of Object.values(entities)) {
    for (const [key, { computed }] of Object.entries(fields as Fields)) {
      if (computed && formulas[name]?.[key] === undefined) {
        throw new Error(`The entity "${name}": the computed field "${key}" has no formula.`);
      }
    }
  }
}

// All that is searched, filtered and computed of other records is what a database can work out.
function checkQueries(domain: DomainData): void {
  const { model, formulas, search, filters, choices } = domain;

  const check = (what: string, entity: string, paths: readonly string[]) => {
    const wrong = paths.find((path) => !isQueryable(domain, entity, path));

    if (wrong !== undefined) {
      throw new Error(`${what}: "${entity}.${wrong}" is worked out by a function, which no database can do.`);
    }
  };

  const checkCondition = (what: string, condition: Condition, refs: Readonly<Record<string, string>>): void => {
    if (condition.kind === 'not') {
      return checkCondition(what, condition.condition, refs);
    }

    if ('conditions' in condition) {
      return condition.conditions.forEach((each) => checkCondition(what, each, refs));
    }

    check(what, condition.kind === 'exists' ? condition.entity : refs['own'] ?? '', Object.keys(condition.where));

    for (const { ref, path } of Object.values(condition.where).filter(isRef)) {
      if (path !== undefined) {
        check(what, refs[ref] ?? '', [path]);
      }
    }
  };

  for (const [entity, own] of Object.entries(formulas)) {
    for (const [name, formula] of Object.entries(own)) {
      if ('entity' in formula) {
        const { computed, target } = fieldAt(model, formula.entity, formula.by);

        if (computed || target !== entity) {
          throw new Error(`The formula of "${entity}.${name}": "${formula.by}" is no stored relation to "${entity}".`);
        }

        check(`The formula of "${entity}.${name}"`, formula.entity, [
          ...('of' in formula ? [formula.of] : []),
          ...Object.keys(formula.where ?? {}),
        ]);
      }
    }
  }

  for (const [entity, paths] of Object.entries(search)) {
    check(`The search of "${entity}"`, entity, paths);
  }

  for (const [entity, own] of Object.entries(filters)) {
    for (const [name, { condition }] of Object.entries(own)) {
      if (Object.hasOwn(model.entities[entity]?.fields ?? {}, name)) {
        throw new Error(`The filter "${name}" of "${entity}" is named like a field.`);
      }

      checkCondition(`The filter "${name}"`, condition, { own: entity });
    }
  }

  for (const [entity, own] of Object.entries(choices)) {
    for (const [name, condition] of Object.entries(own)) {
      const { target = '' } = fieldAt(model, entity, name);

      checkCondition(`The choices of "${entity}.${name}"`, condition, { own: target, from: entity });
    }
  }
}

const isRef = (value: unknown): value is Ref => typeof value === 'object' && value !== null && 'ref' in value;

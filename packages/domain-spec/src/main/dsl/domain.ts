import type {
  ActionKey,
  AnyAction,
  CheckDefinition,
  ChoicesDefinition,
  Complete,
  Condition,
  Domain,
  DomainData,
  EntityMap,
  Fields,
  FilterDefinition,
  FormulasDefinition,
  Model,
  NeedsFormulas,
  Ref,
  SearchDefinition,
} from '../api/index.js';
import { builtInCodes } from '../reading/check.js';
import { fieldsOf, targetOf } from '../reading/fields.js';
import { fieldAt, isQueryable, partsOf } from '../reading/paths.js';

export { defineDomain };

type DomainOptions<
  M extends EntityMap,
  O extends readonly FormulasDefinition[],
  F extends readonly FilterDefinition[],
  A extends readonly AnyAction[],
  C extends readonly string[],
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
  /** The codes a rule or a handler refuses with (`reject`), each the key of its text. */
  errors?: C;
};

/** The business of an app: its model and all that is beside it, in one place. */
function defineDomain<
  M extends EntityMap,
  const O extends readonly FormulasDefinition[] = readonly [],
  const F extends readonly FilterDefinition[] = readonly [],
  const A extends readonly AnyAction[] = readonly [],
  const C extends readonly string[] = readonly [],
>(
  options:
    & DomainOptions<M, O, F, A, C>
    & ([NeedsFormulas<M>] extends [never] ? unknown : { formulas: unknown }),
): Domain<M, F[number], ActionKey<A[number]>, C[number]> {
  const { model, timeZone, formulas = [], search = [], filters = [], choices = [], checks = [], actions = [] } =
    options;
  const errors: readonly string[] = options.errors ?? [];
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

  const domain: Domain<M, F[number], ActionKey<A[number]>, C[number]> = Object.freeze({
    kind: 'domain',
    model,
    // They are what the types say already: only the compiler knows them in their model.
    entities: model.entities as Domain<M, F[number], ActionKey<A[number]>, C[number]>['entities'],
    timeZone,
    formulas: allFormulas,
    search: oncePerEntity('search of', search, (each) => [each.entity, each.paths]),
    filters: named('filter', filters, (each) => each.entity),
    choices: oncePerEntity('choices of', choices, (each) => [each.entity, each.choices]),
    checks: Object.fromEntries(Map.groupBy(checks, (each) => known(each.entity))),
    actions: named('action', actions as readonly AnyAction[], (each) => each.entity.name),
    errors,
    codes: codesOf(model, checks, actions as readonly AnyAction[], errors),
    today,
  });

  checkQueries(domain);
  checkCycles(domain);

  return domain;
}

// Every code of what can be wrong, each once. A name of the app's is none of the built-in ones.
function codesOf(
  { entities }: Model,
  checks: readonly CheckDefinition[],
  actions: readonly AnyAction[],
  errors: readonly string[],
): readonly string[] {
  const ofFields = [
    ...Object.values(entities).map((each) => each.fields as Fields),
    ...actions.flatMap(({ params, result }) => [params, result]),
  ].flatMap(checkNamesIn);
  const ofChecks = new Set([...ofFields, ...checks.map(({ name }) => name)]);

  for (const name of [...ofChecks, ...errors]) {
    if ((builtInCodes as readonly string[]).includes(name)) {
      throw new Error(`"${name}" is a built-in code: a check or an error of the app's has another name.`);
    }
  }

  for (const [index, name] of errors.entries()) {
    if (ofChecks.has(name) || errors.indexOf(name) < index) {
      throw new Error(`There are two: the code "${name}".`);
    }
  }

  return Object.freeze([...builtInCodes, ...ofChecks, ...errors]);
}

// The names of the fields' own checks, also of those within a group, a list and a state.
const checkNamesIn = (fields: Fields): readonly string[] =>
  Object.values(fields).flatMap((field) => [
    ...Object.keys(('check' in field ? field.check : undefined) ?? {}),
    ...(field.kind === 'oneOf' ? Object.values(field.states) : [fieldsOf(field) ?? {}]).flatMap(checkNamesIn),
  ]);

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
        const by = fieldAt(model, formula.entity, formula.by);

        if (by.computed || targetOf(by) !== entity) {
          throw new Error(`The formula of "${entity}.${name}": "${formula.by}" is no stored relation to "${entity}".`);
        }

        const what = `The formula of "${entity}.${name}"`;

        check(what, formula.entity, 'of' in formula ? [formula.of] : []);

        if (formula.where !== undefined) {
          checkCondition(what, formula.where, { own: formula.entity });
        }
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
      const target = targetOf(fieldAt(model, entity, name)) ?? '';

      checkCondition(`The choices of "${entity}.${name}"`, condition, { own: target, from: entity });
    }
  }
}

// The fields of a record a condition asks for, each with its entity.
function fieldsIn(condition: Condition, entity: string): readonly (readonly [string, string])[] {
  if (condition.kind === 'not') {
    return fieldsIn(condition.condition, entity);
  }

  if ('conditions' in condition) {
    return condition.conditions.flatMap((each) => fieldsIn(each, entity));
  }

  const asked = condition.kind === 'exists' ? condition.entity : entity;

  return Object.keys(condition.where).map((path) => [asked, partsOf(path)[0]] as const);
}

// No value of other records is computed from itself. What a function reads only it knows.
function checkCycles({ model, formulas }: DomainData): void {
  const keyOf = (entity: string, name: string) => `${entity}.${name}`;

  const needs = (entity: string, name: string): readonly (readonly [string, string])[] => {
    const formula = formulas[entity]?.[name];

    if (formula === undefined || formula.kind === 'derived' || formula.kind === 'provided') {
      return [];
    }

    if (formula.kind === 'through') {
      const [first, rest] = partsOf(formula.path);
      const target = targetOf(fieldAt(model, entity, first));

      return [[entity, first], ...(target === undefined ? [] : [[target, partsOf(rest)[0]] as const])];
    }

    return [
      ...('of' in formula ? [[formula.entity, formula.of] as const] : []),
      ...(formula.where === undefined ? [] : fieldsIn(formula.where, formula.entity)),
    ];
  };

  const done = new Set<string>();

  const visit = (entity: string, name: string, way: readonly string[]): void => {
    const key = keyOf(entity, name);

    if (way.includes(key)) {
      throw new Error(`A formula is computed from itself: ${[...way.slice(way.indexOf(key)), key].join(' → ')}.`);
    }

    if (!done.has(key)) {
      for (const [other, field] of needs(entity, name)) {
        visit(other, field, [...way, key]);
      }

      done.add(key);
    }
  };

  for (const [entity, own] of Object.entries(formulas)) {
    for (const name of Object.keys(own)) {
      visit(entity, name, []);
    }
  }
}

const isRef = (value: unknown): value is Ref => typeof value === 'object' && value !== null && 'ref' in value;

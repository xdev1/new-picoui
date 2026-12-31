import type {
  ActionKey,
  AnyAction,
  CheckDefinition,
  CheckedCondition,
  ChoicesDefinition,
  Complete,
  ConditionScope,
  Domain,
  DomainAction,
  DomainData,
  DomainFilter,
  DomainFormula,
  EntityMap,
  Fields,
  FilterDefinition,
  FormulasDefinition,
  Model,
  NeedsFormulas,
  SearchDefinition,
} from '../api/index.js';
import { builtInCodes } from '../reading/check.js';
import { checkCondition, conditionLeaves, QueryError } from '../reading/check-condition.js';
import { fieldsOf, targetOf } from '../reading/fields.js';
import { ownOf } from '../reading/own.js';
import { fieldAt, fieldsAlong, isQueryable } from '../reading/paths.js';

export { defineDomain };

type DomainOptions<
  M extends EntityMap,
  O extends readonly FormulasDefinition[],
  F extends readonly FilterDefinition[],
  A extends readonly AnyAction[],
  C extends readonly string[],
> = {
  model: Model<M>;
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
  const { model, formulas = [], search = [], filters = [], choices = [], checks = [], actions = [] } = options;
  const errors: readonly string[] = options.errors ?? [];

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

  const bare: Described = { model, formulas: withoutConditions(allFormulas), filters: {} };
  const allSearch = oncePerEntity('search of', search, (each) => [each.entity, each.paths]);

  for (const [entity, paths] of Object.entries(allSearch)) {
    checkPaths(bare, `The search of "${entity}"`, entity, paths);
  }

  const domain: Domain<M, F[number], ActionKey<A[number]>, C[number]> = Object.freeze({
    kind: 'domain',
    model,
    // They are what the types say already: only the compiler knows them in their model.
    entities: model.entities as Domain<M, F[number], ActionKey<A[number]>, C[number]>['entities'],
    formulas: checkedFormulas(bare, allFormulas),
    search: allSearch,
    filters: checkedFilters(bare, named('filter', filters, (each) => each.entity)),
    choices: checkedChoices(bare, oncePerEntity('choices of', choices, (each) => [each.entity, each.choices])),
    checks: Object.fromEntries(Map.groupBy(checks, (each) => known(each.entity))),
    actions: checkedActions(bare, named('action', actions as readonly AnyAction[], (each) => each.entity.name)),
    errors,
    codes: codesOf(model, checks, actions as readonly AnyAction[], errors),
  });

  checkCycles(domain);
  checkSecrets(domain);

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
      if (computed && ownOf(ownOf(formulas, name), key) === undefined) {
        throw new Error(`The entity "${name}": the computed field "${key}" has no formula.`);
      }
    }
  }
}

// What each kind of condition may use, besides the fields of the records it is asked for.
const scopes = {
  formula: { refs: ['today'], exists: true, filters: false },
  filter: { refs: ['own', 'given', 'today'], exists: true, filters: false },
  action: { refs: ['own', 'today'], exists: true, filters: false },
  choice: { refs: ['own', 'from', 'today'], exists: true, filters: false },
} as const satisfies Record<string, ConditionScope>;

type Described = Pick<DomainData, 'model' | 'formulas' | 'filters'>;

// The formulas without their conditions: all that is needed to check a path.
const withoutConditions = (formulas: ByEntity<FormulasDefinition['formulas']>): DomainData['formulas'] =>
  mapNamed(formulas, (formula): DomainFormula => {
    if (!('entity' in formula)) {
      return formula;
    }

    const { where: _, ...rest } = formula;

    return rest;
  });

function checked(what: string, domain: Described, entity: string, written: unknown, scope: ConditionScope) {
  try {
    return checkCondition(domain, entity, written, scope);
  } catch (error) {
    throw error instanceof QueryError ? new QueryError(error.code, error.at, `${what}: ${error.message}`) : error;
  }
}

function checkPaths({ model, formulas }: Described, what: string, entity: string, paths: readonly string[]): void {
  const wrong = paths.find((path) => fieldAt(model, entity, path) && !isQueryable({ model, formulas }, entity, path));

  if (wrong !== undefined) {
    throw new Error(`${what}: "${entity}.${wrong}" is worked out by a function, which no database can do.`);
  }
}

function checkedFormulas(domain: Described, all: ByEntity<FormulasDefinition['formulas']>): DomainData['formulas'] {
  return mapNamed(all, (formula, entity, name): DomainFormula => {
    if (!('entity' in formula)) {
      return formula;
    }

    const what = `The formula of "${entity}.${name}"`;
    const by = fieldAt(domain.model, formula.entity, formula.by);

    if (by.computed || targetOf(by) !== entity) {
      throw new Error(`${what}: "${formula.by}" is no stored relation to "${entity}".`);
    }

    checkPaths(domain, what, formula.entity, 'of' in formula ? [formula.of] : []);

    const { where, ...rest } = formula;

    return Object.freeze({
      ...rest,
      ...(where === undefined ? {} : { where: checked(what, domain, formula.entity, where, scopes.formula) }),
    });
  });
}

function checkedFilters(domain: Described, all: ByEntity<Named<FilterDefinition>>): DomainData['filters'] {
  return mapNamed(all, ({ entity, name, type, condition }): DomainFilter => {
    if (Object.hasOwn(ownOf(domain.model.entities, entity)?.fields ?? {}, name)) {
      throw new Error(`The filter "${name}" of "${entity}" is named like a field.`);
    }

    return Object.freeze({
      entity,
      name,
      type,
      condition: checked(`The filter "${name}"`, domain, entity, condition, scopes.filter),
    });
  });
}

function checkedChoices(domain: Described, all: ByEntity<ChoicesDefinition['choices']>): DomainData['choices'] {
  return mapNamed(all, (condition, entity, name): CheckedCondition => {
    const target = targetOf(fieldAt(domain.model, entity, name)) ?? '';

    return checked(`The choices of "${entity}.${name}"`, domain, target, condition, { ...scopes.choice, from: entity });
  });
}

function checkedActions(domain: Described, all: ByEntity<Named<AnyAction>>): DomainData['actions'] {
  return mapNamed(all, ({ when, ...action }, entity, name): DomainAction =>
    Object.freeze({
      ...action,
      ...(when === undefined
        ? {}
        : { when: checked(`The \`when\` of "${entity}.${name}"`, domain, entity, when, scopes.action) }),
    }));
}

type Named<T> = Readonly<Record<string, T>>;

type ByEntity<T> = Named<T>;

const mapNamed = <T, R>(
  all: ByEntity<Named<T>>,
  change: (each: T, entity: string, name: string) => R,
): ByEntity<Named<R>> =>
  Object.freeze(
    Object.fromEntries(
      Object.entries(all).map(([entity, own]) => [
        entity,
        Object.freeze(
          Object.fromEntries(Object.entries(own).map(([name, each]) => [name, change(each, entity, name)])),
        ),
      ]),
    ),
  );

// Who reads a record reads what is computed of others: nothing restricted leaves by such a field.
function checkSecrets({ model, formulas }: DomainData): void {
  for (const [entity, own] of Object.entries(formulas)) {
    for (const [name, formula] of Object.entries(own)) {
      const secret = fieldAt(model, entity, name).restricted
        ? undefined
        : readsOf(model, entity, formula).find(([other, field]) => fieldAt(model, other, field).restricted);

      if (secret !== undefined) {
        throw new Error(
          `The formula "${name}" of "${entity}" reads the restricted "${
            secret.join('.')
          }": it has to be restricted too.`,
        );
      }
    }
  }
}

// The fields a formula reads, each with its entity. What a function reads only it knows.
function readsOf(
  model: Model,
  entity: string,
  formula: DomainFormula | undefined,
): readonly (readonly [entity: string, name: string])[] {
  if (formula === undefined || formula.kind === 'derived' || formula.kind === 'provided') {
    return [];
  }

  if (formula.kind === 'through') {
    return fieldsAlong(model, entity, formula.path);
  }

  const asked = formula.where === undefined ? [] : [...conditionLeaves(formula.where, formula.entity)];

  return [
    ...('of' in formula ? fieldsAlong(model, formula.entity, formula.of) : []),
    ...asked.flatMap((each) => fieldsAlong(model, each.entity, each.path)),
  ];
}

// No value of other records is computed from itself. What a function reads only it knows.
function checkCycles({ model, formulas }: DomainData): void {
  const keyOf = (entity: string, name: string) => `${entity}.${name}`;

  const done = new Set<string>();

  const visit = (entity: string, name: string, way: readonly string[]): void => {
    const key = keyOf(entity, name);

    if (way.includes(key)) {
      throw new Error(`A formula is computed from itself: ${[...way.slice(way.indexOf(key)), key].join(' → ')}.`);
    }

    if (!done.has(key)) {
      for (const [other, field] of readsOf(model, entity, ownOf(ownOf(formulas, entity), name))) {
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

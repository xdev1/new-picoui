import type { DomainData, DomainJson } from '../api/index.js';
import { plain } from './plain.js';

export { DOMAIN_FORMAT, domainToJson };

/** The form `domainToJson()` gives. */
const DOMAIN_FORMAT = 2;

// In the place of what cannot be sent: a server in another language writes it itself.
const isFunction = Object.freeze({ kind: 'function' });

/**
 * The description as JSON, for a server in another language and for tools: the entities with their
 * fields, formulas, search, filters, choices, checks, actions and the codes, and the `format` of
 * all of it. A function (a `derived` formula, a check's test) is `{ kind: 'function' }`.
 */
function domainToJson(domain: DomainData): DomainJson {
  const { model, formulas, search, filters, choices, checks, actions, errors, codes } = domain;

  return plain({
    format: DOMAIN_FORMAT,
    entities: Object.fromEntries(
      Object.values(model.entities).map(({ kind: _, id: __, ...entity }) => [entity.name, entity]),
    ),
    formulas,
    search,
    filters: byEntity(filters, ({ type, condition }) => ({
      // A value type gives its field, an id's type its name.
      type: typeof type === 'function' ? (type as () => unknown)() : type,
      condition,
    })),
    choices,
    checks: Object.fromEntries(
      Object.entries(checks).map(([entity, all]) => [entity, all.map(({ entity: _, ...check }) => check)]),
    ),
    actions: byEntity(actions, ({ kind: _, entity: __, ...action }) => action),
    errors,
    codes,
  }, special) as DomainJson;
}

const byEntity = <T>(all: Readonly<Record<string, Readonly<Record<string, T>>>>, read: (each: T) => unknown) =>
  Object.fromEntries(
    Object.entries(all).map(([entity, own]) => [
      entity,
      Object.fromEntries(Object.entries(own).map(([name, each]) => [name, read(each)])),
    ]),
  );

// No function, and an id's type by its name.
function special(value: unknown): unknown {
  if (typeof value === 'function') {
    return isFunction;
  }

  const { kind, name, parse } = typeof value === 'object' && value !== null
    ? value as { kind?: unknown; name?: unknown; parse?: unknown }
    : {};

  return kind === 'id' && typeof parse === 'function' ? { kind, name } : undefined;
}

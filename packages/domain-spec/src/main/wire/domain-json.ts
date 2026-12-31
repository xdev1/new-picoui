import type { DomainData } from '../api/index.js';
import type { Json } from './codec.js';

export { domainToJson };

// In the place of what cannot be sent: a server in another language writes it itself.
const isFunction = Object.freeze({ kind: 'function' });

/**
 * The description as JSON, for a server in another language and for tools: the entities with their
 * fields, formulas, search, filters, choices, checks, actions, the codes and the time zone. A
 * function (a `derived` formula, a check's test, an action's `when`) is `{ kind: 'function' }`.
 */
function domainToJson(domain: DomainData): Json {
  const { model, timeZone, formulas, search, filters, choices, checks, actions, errors, codes } = domain;

  return plain({
    timeZone,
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
  }) as Json;
}

const byEntity = <T>(all: Readonly<Record<string, Readonly<Record<string, T>>>>, read: (each: T) => unknown) =>
  Object.fromEntries(
    Object.entries(all).map(([entity, own]) => [
      entity,
      Object.fromEntries(Object.entries(own).map(([name, each]) => [name, read(each)])),
    ]),
  );

// Only what JSON has: a day or a time as its text, an id's type by its name, no function.
function plain(value: unknown): unknown {
  if (typeof value === 'function') {
    return isFunction;
  }

  if (typeof value !== 'object' || value === null) {
    return value;
  }

  if (Array.isArray(value)) {
    return value.map(plain);
  }

  if (Object.getPrototypeOf(value) !== Object.prototype) {
    return String(value);
  }

  const { kind, name } = value as { kind?: unknown; name?: unknown };

  return kind === 'id'
    ? { kind, name }
    : Object.fromEntries(Object.entries(value).map(([key, each]) => [key, plain(each)]));
}

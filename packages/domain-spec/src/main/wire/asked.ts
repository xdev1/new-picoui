import type { AnyEntity, DomainData, Fields } from '../api/index.js';
import { targetOf } from '../reading/fields.js';
import { isObject } from '../reading/read.js';
import type { Json } from './codec.js';
import { WireError } from './codec.js';
import { isPath } from './paths.js';

export { askedIds, askedInclude, askedObject, askedPlace, askedQuery, askedShown, askedText, refuse };

/** What was sent is no request of the domain: answered as `invalid`. */
function refuse(field: string, code = 'type'): never {
  throw new WireError([{ field, code }]);
}

const isText = (value: unknown): value is string => typeof value === 'string';

const isCount = (value: unknown): value is number => typeof value === 'number' && Number.isInteger(value) && value >= 0;

function askedText(value: unknown, field: string): string {
  return isText(value) ? value : refuse(field);
}

/** An object; one that is left out is an empty one. */
function askedObject(value: unknown, field: string): Json {
  return value === undefined ? {} : isObject(value) ? value : refuse(field);
}

function askedIds(value: unknown, field: string): readonly string[] {
  return Array.isArray(value) && value.every(isText) ? value : refuse(field);
}

const relationOf = (domain: DomainData, entity: AnyEntity, name: string): Fields | undefined => {
  const fields = entity.fields as Fields;
  const target = Object.hasOwn(fields, name) ? targetOf(fields[name]) : undefined;

  return target === undefined ? undefined : domain.model.entities[target]?.fields as Fields | undefined;
};

/** The fields of another record that are shown. */
function askedShown(fields: Fields, value: unknown, field: string): readonly string[] {
  const names = askedIds(value, field);

  return names.every((name) => Object.hasOwn(fields, name)) ? names : refuse(field, 'unknown');
}

/** The related records a query asks for: by relation, the fields of each. */
function askedInclude(domain: DomainData, entity: AnyEntity, value: unknown): Json {
  const include = askedObject(value, 'include');

  for (const [name, shown] of Object.entries(include)) {
    const target = relationOf(domain, entity, name);

    if (target === undefined) {
      refuse(`include.${name}`, 'unknown');
    }

    askedShown(target, shown, `include.${name}`);
  }

  return include;
}

function checkPage(page: unknown): void {
  if (page !== undefined && !(isObject(page) && isCount(page['offset']) && isCount(page['limit']))) {
    refuse('page');
  }
}

function checkSort(domain: DomainData, entity: AnyEntity, sort: unknown): void {
  const entries = sort === undefined ? [] : Array.isArray(sort) ? sort : [sort];

  for (const each of entries) {
    const path = isObject(each) && ['asc', 'desc'].includes(String(each['direction'])) ? each['by'] : each;

    if (!isText(path)) {
      refuse('sort');
    }

    if (!isPath(domain, entity.name, path)) {
      refuse('sort', 'unknown');
    }
  }
}

/** A query without its `where`, which is read by the fields (`conditionFromJson`). */
function askedQuery(domain: DomainData, entity: AnyEntity, value: unknown): Json {
  const { where: _, search, sort, page, include, ...other } = askedObject(value, 'query');
  const unknown = Object.keys(other)[0];

  if (unknown !== undefined) {
    refuse(`query.${unknown}`, 'unknown');
  }

  if (search !== undefined && !isText(search)) {
    refuse('search');
  }

  checkSort(domain, entity, sort);
  checkPage(page);

  return {
    ...(search === undefined ? {} : { search }),
    ...(sort === undefined ? {} : { sort }),
    ...(page === undefined ? {} : { page }),
    ...(include === undefined ? {} : { include: askedInclude(domain, entity, include) }),
  };
}

/** Where a record is moved to: before or after another one, with what changes along. */
function askedPlace(value: unknown): Json {
  const { before, after, changes, ...other } = isObject(value) ? value : refuse('to');

  // One of the two, and nothing else.
  const isOne = (before === undefined) !== (after === undefined) && isText(before ?? after);

  if (!isOne || Object.keys(other).length > 0) {
    refuse('to');
  }

  return {
    ...(isText(before) ? { before } : { after }),
    ...(changes === undefined ? {} : { changes: askedObject(changes, 'to.changes') }),
  };
}

import type { AnyEntity, AnyQuery, DomainData, Fields } from '../api/index.js';
import { checkQuery } from '../reading/check-condition.js';
import { isObject } from '../reading/read.js';
import type { Json } from './codec.js';
import { conditionFromJson, WireError } from './codec.js';

export { askedIds, askedInclude, askedObject, askedPlace, askedQuery, askedShown, askedText, refuse };

/** What was sent is no request of the domain: answered as `malformed`. */
function refuse(field: string, code = 'type'): never {
  throw new WireError([{ field, code }]);
}

const isText = (value: unknown): value is string => typeof value === 'string';

const isNumber = (value: unknown): value is number => typeof value === 'number';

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

/** The fields of another record that are shown. */
function askedShown(fields: Fields, value: unknown, field: string): readonly string[] {
  const names = askedIds(value, field);

  return names.every((name) => Object.hasOwn(fields, name)) ? names : refuse(field, 'unknown');
}

/** The related records a query asks for: by relation, the fields of each. */
function askedInclude(domain: DomainData, entity: AnyEntity, value: unknown): Json {
  return askedQuery(domain, entity, value === undefined ? {} : { include: value })['include'] as Json | undefined ?? {};
}

function checkSort(sort: unknown): void {
  for (const each of [sort ?? []].flat()) {
    if (!isText(each) && !(isObject(each) && isText(each['by']))) {
      refuse('sort');
    }
  }
}

/** A query, checked, as it is written in code: its conditions with the values their fields have. */
function askedQuery(domain: DomainData, entity: AnyEntity, value: unknown): Json {
  const { where, ...query } = askedObject(value, 'query');
  const { search, sort, page, include, ...other } = query;
  const unknown = Object.keys(other)[0];

  if (unknown !== undefined) {
    refuse(`query.${unknown}`, 'unknown');
  }

  if (search !== undefined && !isText(search)) {
    refuse('search');
  }

  checkSort(sort);

  if (page !== undefined && !(isObject(page) && isNumber(page['offset']) && isNumber(page['limit']))) {
    refuse('page');
  }

  for (const [name, shown] of Object.entries(askedObject(include, 'include'))) {
    askedIds(shown, `include.${name}`);
  }

  const asked = {
    ...query,
    ...(where === undefined ? {} : { where: conditionFromJson(domain, entity.name, where) }),
  };

  checkQuery(domain, entity.name, asked as AnyQuery);

  return asked;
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

import type { About, AnyEntity, Data, DomainData, Fields, WriteResult } from '../api/index.js';
import { QueryError } from '../reading/check-condition.js';
import { targetOf } from '../reading/fields.js';
import { fieldsToJson } from '../reading/json.js';
import { ownOf } from '../reading/own.js';
import { isObject } from '../reading/read.js';
import { askedIds, askedInclude, askedObject, askedPlace, askedQuery, askedShown, askedText, refuse } from './asked.js';
import type { Json } from './codec.js';
import { entityOf, recordToJson, sentFields, WireError } from './codec.js';
import type { WireResponse } from './requests.js';

export { answer };

type Values = Readonly<Record<string, unknown>>;

// The data provider as it is called at run time.
type AnyData = {
  readonly domain: DomainData;
  about(): Promise<About>;
  find(entity: AnyEntity, query: object): Promise<{ records: readonly Values[]; total: number; can: Values }>;
  get(entity: AnyEntity, id: unknown, options: object): Promise<Values | undefined>;
  choices(entity: AnyEntity, field: unknown, query: unknown): Promise<{ records: readonly Values[]; total: number }>;
  create(entity: AnyEntity, values: unknown): Promise<WriteResult<Values>>;
  update(entity: AnyEntity, id: unknown, changes: unknown, options: object): Promise<WriteResult<Values>>;
  remove(entity: AnyEntity, ids: unknown): Promise<WriteResult<undefined>>;
  move(entity: AnyEntity, id: unknown, to: unknown): Promise<WriteResult<undefined>>;
  run(action: unknown, ...args: readonly unknown[]): Promise<WriteResult<unknown>>;
};

/**
 * The backend's end of the wire: carries a request out with a user's data provider, and gives its
 * answer as JSON. What does not fit the domain is answered as `malformed`, so nothing a client
 * sends throws; a bug does.
 */
async function answer(data: Data, request: unknown): Promise<WireResponse> {
  try {
    return await answerOf(data as unknown as AnyData, isObject(request) ? request : {});
  } catch (error) {
    if (error instanceof WireError) {
      return { ok: false, error: { kind: 'malformed', code: 'shape', at: error.problems[0]?.field ?? '' } };
    }

    if (error instanceof QueryError) {
      return { ok: false, error: { kind: 'malformed', code: error.code, at: error.at } };
    }

    throw error;
  }
}

// A record's values or an action's parameters: an object, which the engine checks by the fields.
const askedValues = (value: unknown, field: string): Json => (isObject(value) ? value : refuse(field));

async function answerOf(data: AnyData, request: Json): Promise<WireResponse> {
  const { domain } = data;

  if (request['call'] === 'about') {
    const { timeZone, today } = await data.about();

    return { ok: true, value: { timeZone, today: String(today) } };
  }

  const entity = entityOf(domain, request['entity']);
  const record = (values: Values) => recordToJson(domain, entity, values);
  const written = <V>(result: WriteResult<V>, toJson: (value: V) => unknown): WireResponse =>
    result.ok ? { ok: true, value: toJson(result.value) } : result;

  switch (request['call']) {
    case 'find': {
      const page = await data.find(entity, askedQuery(domain, entity, request['query']));

      return { ok: true, value: { ...page, records: page.records.map(record) } };
    }

    case 'get': {
      const include = askedInclude(domain, entity, request['include']);
      const found = await data.get(entity, askedText(request['id'], 'id'), { include });

      return { ok: true, value: found === undefined ? null : record(found) };
    }

    case 'choices': {
      const field = askedText(request['field'], 'field');
      const relation = ownOf(entity.fields as Fields, field);
      const target = targetOf(relation) === undefined
        ? refuse('field', 'unknown')
        : entityOf(domain, targetOf(relation));
      const { id, values, show, search, page: part, ...other } = askedObject(request['query'], 'query');

      if (Object.keys(other).length > 0 || (search !== undefined && typeof search !== 'string')) {
        refuse('query');
      }

      const page = await data.choices(entity, field, {
        ...(id === undefined ? {} : { id: askedText(id, 'query.id') }),
        values: askedObject(values, 'query.values'),
        show: askedShown(target.fields, show, 'query.show'),
        ...(search === undefined ? {} : { search }),
        ...askedQuery(domain, target, part === undefined ? {} : { page: part }),
      });

      return {
        ok: true,
        value: {
          ...page,
          records: page.records.map((each) => ({ id: each['id'], ...sentFields(target.fields, each) })),
        },
      };
    }

    case 'create':
      return written(await data.create(entity, askedValues(request['values'], 'values')), record);

    case 'update': {
      const { version } = request;
      const options = version === undefined ? {} : { version: askedText(version, 'version') };

      return written(
        await data.update(entity, askedText(request['id'], 'id'), askedValues(request['changes'], 'changes'), options),
        record,
      );
    }

    case 'remove':
      return written(await data.remove(entity, askedIds(request['ids'], 'ids')), () => undefined);

    case 'move':
      if (entity.order === undefined) {
        refuse('call', 'unknown');
      }

      return written(
        await data.move(entity, askedText(request['id'], 'id'), askedPlace(request['to'])),
        () => undefined,
      );

    case 'run': {
      const { action: name, ids, params } = request;
      const action = typeof name === 'string' ? ownOf(ownOf(domain.actions, entity.name), name) : undefined;

      if (action === undefined) {
        throw new WireError([{ field: 'action', code: 'unknown' }]);
      }

      const on = action.on === 'entity' ? [] : [typeof ids === 'string' ? ids : askedIds(ids, 'ids')];
      const args = [...on, ...(params === undefined ? [] : [askedValues(params, 'params')])];
      const one = (value: unknown) => (isObject(value) ? fieldsToJson(action.result, value) : undefined);

      return written(await data.run(action, ...args), (value) => (Array.isArray(value) ? value.map(one) : one(value)));
    }

    default:
      throw new WireError([{ field: 'call', code: 'unknown' }]);
  }
}

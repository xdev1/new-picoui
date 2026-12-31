import type { AnyEntity, Data, DomainData, Fields, WriteResult } from '../api/index.js';
import { targetOf } from '../reading/fields.js';
import { fieldsToJson } from '../reading/json.js';
import { isObject } from '../reading/read.js';
import type { Json } from './codec.js';
import { conditionFromJson, entityOf, recordToJson, WireError } from './codec.js';
import type { WireResponse } from './requests.js';

export { answer };

type Values = Readonly<Record<string, unknown>>;

// The data provider as it is called at run time.
type AnyData = {
  readonly domain: DomainData;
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
 * answer as JSON. What does not fit the domain is answered as `invalid`; a bug throws.
 */
async function answer(data: Data, request: unknown): Promise<WireResponse> {
  try {
    return await answerOf(data as unknown as AnyData, isObject(request) ? request : {});
  } catch (error) {
    if (error instanceof WireError) {
      return { ok: false, error: { kind: 'invalid', problems: error.problems } };
    }

    throw error;
  }
}

async function answerOf(data: AnyData, request: Json): Promise<WireResponse> {
  const { domain } = data;
  const entity = entityOf(domain, request['entity']);
  const record = (values: Values) => recordToJson(domain, entity, values);
  const written = <V>(result: WriteResult<V>, toJson: (value: V) => unknown): WireResponse =>
    result.ok ? { ok: true, value: toJson(result.value) } : result;

  switch (request['call']) {
    case 'find': {
      const { where, ...query } = isObject(request['query']) ? request['query'] : {};
      const page = await data.find(entity, {
        ...query,
        ...(where === undefined ? {} : { where: conditionFromJson(domain, entity.name, where) }),
      });

      return { ok: true, value: { ...page, records: page.records.map(record) } };
    }

    case 'get': {
      const found = await data.get(entity, request['id'], { include: request['include'] ?? {} });

      return { ok: true, value: found === undefined ? null : record(found) };
    }

    case 'choices': {
      const target = entityOf(domain, targetOf((entity.fields as Fields)[String(request['field'])]));
      const page = await data.choices(entity, request['field'], request['query']);

      return {
        ok: true,
        value: {
          ...page,
          records: page.records.map((each) => ({ id: each['id'], ...fieldsToJson(target.fields, each) })),
        },
      };
    }

    case 'create':
      return written(await data.create(entity, request['values']), record);

    case 'update': {
      const { id, changes, version } = request;

      return written(await data.update(entity, id, changes, version === undefined ? {} : { version }), record);
    }

    case 'remove':
      return written(await data.remove(entity, request['ids']), () => undefined);

    case 'move':
      return written(await data.move(entity, request['id'], request['to']), () => undefined);

    case 'run': {
      const { action: name, ids, params } = request;
      const action = typeof name === 'string' ? domain.actions[entity.name]?.[name] : undefined;

      if (action === undefined) {
        throw new WireError([{ field: 'action', code: 'unknown' }]);
      }

      const args = [...(action.on === 'entity' ? [] : [ids]), ...(params === undefined ? [] : [params])];
      const one = (value: unknown) => (isObject(value) ? fieldsToJson(action.result, value) : undefined);

      return written(await data.run(action, ...args), (value) => (Array.isArray(value) ? value.map(one) : one(value)));
    }

    default:
      throw new WireError([{ field: 'call', code: 'unknown' }]);
  }
}

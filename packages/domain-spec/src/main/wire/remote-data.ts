import type {
  AnyAction,
  AnyEntity,
  Data,
  Domain,
  EntityMap,
  Fields,
  FilterDefinition,
  Problem,
  WriteResult,
} from '../api/index.js';
import type { QueryErrorCode } from '../reading/check-condition.js';
import { QueryError } from '../reading/check-condition.js';
import { targetOf } from '../reading/fields.js';
import { isObject, readFields } from '../reading/read.js';
import type { Json } from './codec.js';
import { changesToJson, conditionToJson, entityOf, recordFromJson, relatedFromJson, WireError } from './codec.js';
import type { WireRequest, WireResponse, WireSend } from './requests.js';

export { remoteData };

type Values = Readonly<Record<string, unknown>>;

type Files<M extends EntityMap, X extends FilterDefinition, A extends string> = Pick<
  Data<M, X, A>,
  'upload' | 'discard' | 'fileUrl'
>;

/**
 * The views' end of the wire: a data provider that sends each call as JSON (`send`: the app's, e.g.
 * over HTTP) and reads the answer by the domain. Files are no JSON: `files` has their functions.
 */
function remoteData<M extends EntityMap, X extends FilterDefinition, A extends string, C extends string>(
  domain: Domain<M, X, A, C>,
  send: WireSend,
  files?: Files<M, X, A>,
): Data<M, X, A> {
  // What a reading call gets, or the refusal thrown: it has no result to give one in.
  const read = async (request: WireRequest, signal?: AbortSignal): Promise<unknown> => {
    const response = await send(request);

    signal?.throwIfAborted();

    if (!response.ok) {
      const { error } = response;

      throw error.kind === 'malformed'
        ? new QueryError(error.code as QueryErrorCode, error.at, `The backend refused "${error.at}": ${error.code}.`)
        : new Error(`The backend refused: ${error.kind}.`);
    }

    return response.value;
  };

  const written = async <V>(request: WireRequest, value: (json: unknown) => V): Promise<WriteResult<V>> => {
    const response: WireResponse = await send(request);

    return response.ok ? { ok: true, value: value(response.value) } : response;
  };

  const record = (entity: AnyEntity) => (json: unknown) => recordFromJson(domain, entity, json);
  const pageOf = (json: unknown, each: (json: unknown) => unknown) => {
    const { records, ...rest } = isObject(json) ? json : {};

    return { ...rest, records: (Array.isArray(records) ? records : []).map(each) };
  };

  const noFiles = (): never => {
    throw new Error('Files are not sent as JSON: `remoteData(domain, send, files)` has their functions.');
  };

  return {
    domain,

    async about(signal?: AbortSignal) {
      const { timeZone, today } = await read({ call: 'about' }, signal) as { timeZone: string; today: string };

      return { timeZone, today: Temporal.PlainDate.from(today) };
    },

    async find(entity: AnyEntity, { where, ...query }: Json = {}, signal?: AbortSignal) {
      const asked = { ...query, ...(where === undefined ? {} : { where: conditionToJson(where) }) };

      return pageOf(await read({ call: 'find', entity: entity.name, query: asked }, signal), record(entity));
    },

    async get(entity: AnyEntity, id: string, { include }: { include?: Json } = {}, signal?: AbortSignal) {
      const request = { call: 'get', entity: entity.name, id, ...(include === undefined ? {} : { include }) } as const;
      const found = await read(request, signal);

      return found === null || found === undefined ? undefined : record(entity)(found);
    },

    async choices(entity: AnyEntity, field: string, { values, ...query }: Json, signal?: AbortSignal) {
      const target = entityOf(domain, targetOf((entity.fields as Fields)[field]));
      const asked = { ...query, values: changesToJson(entity.fields, isObject(values) ? values : {}) };

      return pageOf(
        await read({ call: 'choices', entity: entity.name, field, query: asked }, signal),
        (each) => relatedFromJson(target, each),
      );
    },

    create: (entity: AnyEntity, values: Values) =>
      written({ call: 'create', entity: entity.name, values: changesToJson(entity.fields, values) }, record(entity)),

    update: (entity: AnyEntity, id: string, changes: Values, { version }: { version?: string } = {}) =>
      written(
        {
          call: 'update',
          entity: entity.name,
          id,
          changes: changesToJson(entity.fields, changes),
          ...(version === undefined ? {} : { version }),
        },
        record(entity),
      ),

    remove: (entity: AnyEntity, ids: readonly string[]) =>
      written({ call: 'remove', entity: entity.name, ids }, () => undefined),

    move: (entity: AnyEntity, id: string, { changes, ...place }: Json) =>
      written(
        {
          call: 'move',
          entity: entity.name,
          id,
          to: { ...place, ...(isObject(changes) ? { changes: changesToJson(entity.fields, changes) } : {}) },
        },
        () => undefined,
      ),

    run(action: AnyAction, ...args: readonly unknown[]) {
      const [ids, params] = (action.on === 'entity' ? [undefined, ...args] : args) as [never, Values?];
      const one = (json: unknown) => resultFromJson(action, json);

      return written(
        {
          call: 'run',
          entity: action.entity.name,
          action: action.name,
          ...(ids === undefined ? {} : { ids }),
          ...(params === undefined ? {} : { params: changesToJson(action.params, params) }),
        },
        (json) => (Array.isArray(json) ? json.map(one) : one(json)),
      );
    },

    upload: files?.upload ?? noFiles,
    discard: files?.discard ?? noFiles,
    fileUrl: files?.fileUrl ?? noFiles,
  } as unknown as Data<M, X, A>;
}

function resultFromJson(action: AnyAction, json: unknown): unknown {
  if (Object.keys(action.result).length === 0) {
    return undefined;
  }

  const problems: Problem[] = [];
  const result = readFields(action.result, isObject(json) ? json : {}, 'result.', problems);

  if (problems.length > 0) {
    throw new WireError(problems);
  }

  return result;
}

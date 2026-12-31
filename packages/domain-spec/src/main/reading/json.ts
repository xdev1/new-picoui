import type { AnyEntity, FieldData, Fields, Problem, RecordOf, Result, SeenRecordOf } from '../api/index.js';
import { checkFields } from './check.js';
import { isMany, singleOf } from './fields.js';
import { ownOf } from './own.js';
import { isObject, readFields } from './read.js';

export { fieldsToJson, fromJson, toJson, valueToJson };

type Values = Readonly<Record<string, unknown>>;

/**
 * A record as JSON: dates and times as ISO texts, an empty field left out. What is no field of the entity is not in it.
 */
function toJson<E extends AnyEntity>(entity: E, record: RecordOf<E> | SeenRecordOf<E>): Values {
  const { id, version, hidden, ...values } = record as Values;

  return {
    id,
    version,
    ...(Array.isArray(hidden) && hidden.length > 0 ? { hidden } : {}),
    ...fieldsToJson(entity.fields, values),
  };
}

function fieldsToJson(fields: Fields, values: Values): Values {
  return Object.fromEntries(
    Object.entries(fields)
      .map(([name, field]) => [name, valueToJson(field, values[name])] as const)
      .filter(([, value]) => value !== undefined),
  );
}

function valueToJson(field: FieldData, value: unknown): unknown {
  if (value === undefined || value === '') {
    return undefined;
  }

  if (isMany(field)) {
    const single = singleOf(field);

    return (value as readonly unknown[]).map((each) => valueToJson(single, each));
  }

  switch (field.kind) {
    case 'date':
    case 'dateTime':
    case 'time':
    case 'instant':
      return String(value);

    case 'group':
    case 'file': {
      const inner = fieldsToJson(field.fields, value as Values);

      return Object.keys(inner).length === 0 ? undefined : inner;
    }

    case 'list':
      return (value as readonly Values[]).map((each) => fieldsToJson(field.fields, each));

    case 'oneOf': {
      const state = value as Values;

      return { is: state['is'], ...fieldsToJson(ownOf(field.states, String(state['is'])) ?? {}, state) };
    }

    default:
      return value;
  }
}

/** A record from JSON, checked: its values, or what is wrong, by field. A field its user may not see is no mistake. */
function fromJson<E extends AnyEntity>(entity: E, input: unknown): Result<SeenRecordOf<E>> {
  const problems: Problem[] = [];

  if (!isObject(input)) {
    return failed([{ field: '', code: 'type' }]);
  }

  const { id, version } = input;

  const hidden = (Array.isArray(input['hidden']) ? input['hidden'] : [])
    .filter((name) => ownOf(entity.fields as Fields, name)?.restricted === true);

  for (const [field, value] of Object.entries({ id, version })) {
    if (typeof value !== 'string' || value === '') {
      problems.push({ field, code: value === undefined ? 'required' : 'type' });
    }
  }

  const values = readFields(entity.fields, input, '', problems);
  const isKnown = ({ field }: Problem) => problems.some((each) => each.field === field);
  const further = checkFields(entity.fields, values, { skip: hidden }).filter((each) => !isKnown(each));

  if (problems.length + further.length > 0) {
    return failed([...problems, ...further]);
  }

  const seen = Object.fromEntries(Object.entries(values).filter(([name]) => !hidden.includes(name)));

  return { ok: true, value: { ...seen, id, version, hidden } as unknown as SeenRecordOf<E> };
}

const failed = (problems: readonly Problem[]) => ({ ok: false, error: { kind: 'invalid', problems } } as const);

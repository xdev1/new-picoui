import type { AnyEntity, BuiltInCode, DomainData, FieldData, Fields, Problem } from '../api/index.js';
import { isMany, singleOf } from './fields.js';
import { ownOf } from './own.js';
import { isEmpty, isObject } from './read.js';

export { builtInCodes, checkFields, checkRecord, checkTogether, checkValue };

/** The codes every app has, each the key of a text. */
const builtInCodes = [
  'required',
  'type',
  'choice',
  'email',
  'url',
  'minLength',
  'maxLength',
  'min',
  'max',
  'minItems',
  'maxItems',
  'readOnly',
  'notFound',
  'unique',
  'file',
] as const satisfies readonly BuiltInCode[];

type Values = Readonly<Record<string, unknown>>;

type CheckOptions = {
  /** What the fields' paths begin with. */
  readonly path?: string;
  /** Names of fields that are not checked: hidden ones, computed ones. */
  readonly skip?: readonly string[];
};

// The HTML standard's rule of `<input type="email">`.
const emailPattern =
  /^[a-z\d.!#$%&'*+/=?^_`{|}~-]+@[a-z\d](?:[a-z\d-]{0,61}[a-z\d])?(?:\.[a-z\d](?:[a-z\d-]{0,61}[a-z\d])?)*$/i;

/**
 * What is wrong with the values of a record: each field's own check, then the checks of several
 * fields.
 */
function checkRecord(
  domain: DomainData,
  entity: AnyEntity,
  values: Values,
  options?: CheckOptions,
): readonly Problem[] {
  const problems = checkFields(entity.fields, values, options);

  return [...problems, ...checkTogether(domain, entity.name, values, problems)];
}

/**
 * The checks of several fields, each only when all its fields have a value and none of them is
 * among the `problems`. Its message is at the last of them.
 */
function checkTogether(
  domain: DomainData,
  entity: string,
  values: Values,
  problems: readonly Problem[] = [],
): readonly Problem[] {
  const isWrong = (name: string) => problems.some(({ field }) => field === name || field.startsWith(`${name}.`));

  return (ownOf(domain.checks, entity) ?? []).flatMap(({ name, fields, test }) => {
    const last = fields.at(-1);
    const isAsked = fields.every((each) => !isEmpty(values[each]) && !isWrong(each));

    return last !== undefined && isAsked && !test(values as never) ? [{ field: last, code: name }] : [];
  });
}

/** What is wrong with the values of the fields, one problem per field at most. */
function checkFields(fields: Fields, values: Values, { path = '', skip = [] }: CheckOptions = {}): readonly Problem[] {
  return Object.entries(fields)
    .filter(([name]) => !skip.includes(name))
    .flatMap(([name, field]) => checkValue(field, values[name], `${path}${name}`));
}

/** What is wrong with a value. */
function checkValue(field: FieldData, value: unknown, path: string): readonly Problem[] {
  const items = isMany(field) || field.kind === 'list' ? value as readonly unknown[] | undefined : undefined;
  const isMissing = isMany(field) ? items === undefined || items.length === 0 : isEmpty(value);

  if (isMissing) {
    return field.required ? [{ field: path, code: 'required' }] : [];
  }

  if (isMany(field)) {
    const single = singleOf(field);

    // One message for all of them.
    return (items ?? []).flatMap((each) => checkValue(single, each, path)).slice(0, 1);
  }

  switch (field.kind) {
    case 'group':
    case 'file':
      return checkFields(field.fields, asValues(value), { path: `${path}.` });

    case 'oneOf': {
      const values = asValues(value);

      return checkFields(ownOf(field.states, String(values['is'])) ?? {}, values, { path: `${path}.` });
    }

    case 'list':
      return [
        ...limit(path, 'minItems', field.minItems, (min) => (items ?? []).length < min),
        ...limit(path, 'maxItems', field.maxItems, (max) => (items ?? []).length > max),
        ...(items ?? []).flatMap((each, index) =>
          checkFields(field.fields, asValues(each), { path: `${path}.${index}.` })
        ),
      ];

    default:
      return [...limitsOf(field, value, path), ...ownCheck(field, value, path)].slice(0, 1);
  }
}

const asValues = (value: unknown): Values => (isObject(value) ? value : {});

function limitsOf(field: FieldData, value: unknown, path: string): readonly Problem[] {
  switch (field.kind) {
    case 'number':
      return [
        ...limit(path, 'min', field.min, (min) => (value as number) < min),
        ...limit(path, 'max', field.max, (max) => (value as number) > max),
      ];

    case 'choice':
      return typeof value !== 'string' || field.values.includes(value) ? [] : [{ field: path, code: 'choice' }];

    case 'text':
    case 'longText':
    case 'email':
    case 'url':
    case 'password': {
      if (typeof value !== 'string') {
        return [];
      }

      if (field.kind === 'email' && !emailPattern.test(value)) {
        return [{ field: path, code: 'email' }];
      }

      if (field.kind === 'url' && !URL.canParse(value)) {
        return [{ field: path, code: 'url' }];
      }

      return [
        ...limit(path, 'minLength', field.minLength, (min) => value.length < min),
        ...limit(path, 'maxLength', field.maxLength, (max) => value.length > max),
      ];
    }

    default:
      return [];
  }
}

function limit(
  field: string,
  code: 'min' | 'max' | 'minLength' | 'maxLength' | 'minItems' | 'maxItems',
  value: number | undefined,
  isBroken: (limit: number) => boolean,
): readonly Problem[] {
  return value !== undefined && isBroken(value)
    ? [{ field, code, params: { [code.startsWith('min') ? 'min' : 'max']: value } }]
    : [];
}

function ownCheck(field: FieldData, value: unknown, path: string): readonly Problem[] {
  const checks = 'check' in field ? Object.entries(field.check ?? {}) : [];
  const code = checks.find(([, test]) => !test(value as never))?.[0];

  return code === undefined ? [] : [{ field: path, code }];
}

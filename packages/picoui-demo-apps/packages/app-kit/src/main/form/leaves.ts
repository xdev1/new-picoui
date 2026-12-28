import { z } from 'zod';

import type { AnyFieldSpec, FieldMap, FieldMessage } from '../api/index.js';
import { withoutUndefined } from '../shared/utils.js';
import { isEmpty, readPath } from '../shared/values.js';

export type { FormLeaf };
export { checkLeaf, leavesOf, mapOf, newItem, shownValue, typedValues };

/** A field of a form as the engine has it: its path, its spec, and its group's (`address.city`: `address`). */
type FormLeaf = {
  readonly path: string;
  readonly spec: AnyFieldSpec;
  readonly group?: { readonly key: string; readonly spec: AnyFieldSpec };
  readonly schema: z.ZodType;
};

/** The fields a form edits (none computed), a group's as their own, in their order. */
function leavesOf(map: FieldMap, only?: readonly string[]): readonly FormLeaf[] {
  return Object.entries(map).flatMap(([key, spec]): FormLeaf[] => {
    if (spec.computed || (only !== undefined && !only.includes(key))) {
      return [];
    }

    if (spec.kind === 'group') {
      return Object.entries(spec.fields ?? {}).map(([inner, innerSpec]) => ({
        path: `${key}.${inner}`,
        spec: innerSpec,
        group: { key, spec },
        schema: schemaOf(innerSpec),
      }));
    }

    return [{ path: key, spec, schema: schemaOf(spec) }];
  });
}

/** The fields of the leaves, a group as a whole. */
const mapOf = (leaves: readonly FormLeaf[]): FieldMap =>
  Object.fromEntries(
    leaves.map(({ path, spec, group }) => (group === undefined ? [path, spec] : [group.key, group.spec])),
  );

// What Zod checks of a field's value as its picoui field has it (a date as the picker's text).
function schemaOf(spec: AnyFieldSpec): z.ZodType {
  const several = spec.multiple || spec.kind === 'files' || spec.kind === 'list';

  if (several) {
    const item = spec.kind === 'choice' && spec.values !== undefined
      ? z.enum(spec.values as [string, ...string[]])
      : z.unknown();
    let array = z.array(item);

    if (spec.minItems !== undefined) {
      array = array.min(spec.minItems);
    }

    return spec.maxItems === undefined ? array : array.max(spec.maxItems);
  }

  switch (spec.kind) {
    case 'number': {
      let number = z.number();

      number = spec.min === undefined ? number : number.min(spec.min);
      number = spec.max === undefined ? number : number.max(spec.max);

      return spec.step === undefined ? number : number.multipleOf(spec.step);
    }

    case 'boolean':
      return z.boolean();

    case 'choice':
      return z.enum((spec.values ?? []) as [string, ...string[]]);

    case 'date':
      return z.iso.date();

    case 'dateTime':
      return z.iso.datetime({ local: true });

    case 'time':
      return z.iso.time();

    case 'email':
      return textSchema(z.email(), spec);

    case 'url':
      return textSchema(z.url(), spec);

    default:
      return textSchema(z.string(), spec);
  }
}

function textSchema(schema: z.ZodString | z.ZodEmail | z.ZodURL, spec: AnyFieldSpec): z.ZodType {
  let text = schema;

  text = spec.minLength === undefined ? text : text.min(spec.minLength);

  return spec.maxLength === undefined ? text : text.max(spec.maxLength);
}

/**
 * The message of a field's value (its picoui field's), or `undefined`: required, then Zod's checks, then the app's
 * own (`check`, with the typed values). A field of a group that is not required needs a value only once one of the
 * group's fields has one.
 */
function checkLeaf(
  leaf: FormLeaf,
  shown: Readonly<Record<string, unknown>>,
  typed: () => Readonly<Record<string, unknown>>,
  leaves: readonly FormLeaf[],
): FieldMessage | undefined {
  const value = cleaned(leaf.spec, shown[leaf.path]);

  if (isEmpty(value)) {
    const group = leaf.group;
    const groupUsed = group === undefined
      || group.spec.requiredGroup === true
      || leaves.some((other) => other.group?.key === group.key && !isEmpty(shown[other.path]));

    if (leaf.spec.presence === 'required' && groupUsed) {
      return { key: 'required' };
    }

    return (leaf.spec.minItems ?? 0) > 0 ? { key: 'listMin', params: { count: leaf.spec.minItems } } : undefined;
  }

  const result = leaf.schema.safeParse(value);

  if (!result.success) {
    return messageOf(leaf.spec, result.error.issues[0]);
  }

  const values = typed();
  const own = leaf.spec.check?.(readPath(values, leaf.path) as never, values);

  return own === undefined ? undefined : { key: own };
}

function messageOf(spec: AnyFieldSpec, issue: z.core.$ZodIssue | undefined): FieldMessage {
  switch (issue?.code) {
    case 'too_small':
    case 'too_big': {
      const small = issue.code === 'too_small';

      if (issue.origin === 'array') {
        return { key: small ? 'listMin' : 'listMax', params: { count: small ? spec.minItems : spec.maxItems } };
      }

      if (issue.origin === 'string') {
        return { key: small ? 'textMin' : 'textMax', params: { count: small ? spec.minLength : spec.maxLength } };
      }

      if (spec.min !== undefined && spec.max !== undefined) {
        return { key: 'numberBetween', params: { min: spec.min, max: spec.max } };
      }

      return small ? { key: 'numberMin', params: { min: spec.min } } : { key: 'numberMax', params: { max: spec.max } };
    }

    case 'invalid_format':
      return { key: spec.kind === 'email' ? 'email' : spec.kind === 'url' ? 'url' : 'dateType' };

    case 'not_multiple_of':
      return { key: 'numberStep', params: { step: spec.step } };

    case 'invalid_value':
      return { key: 'choice' };

    case 'invalid_type':
      return { key: spec.kind === 'number' ? 'numberType' : 'invalid' };

    default:
      return { key: 'invalid' };
  }
}

// A line of text without the spaces at its ends; a web address with its scheme, which users leave out.
function cleaned(spec: AnyFieldSpec, value: unknown): unknown {
  if (typeof value !== 'string' || !['text', 'email', 'url'].includes(spec.kind)) {
    return value;
  }

  const text = value.trim();

  return spec.kind === 'url' && text !== '' && !/^[a-z][a-z0-9+.-]*:/i.test(text) ? `https://${text}` : text;
}

const minutes = { smallestUnit: 'minute' } as const;

/**
 * A typed value as its picoui field shows it: `''`, `null`, `false` or `[]` while empty, a date as the picker's text. A
 * list's items stay typed, each as its form would give it.
 */
function shownValue(spec: AnyFieldSpec, value: unknown, zone: string): unknown {
  if (spec.kind === 'list') {
    const items = Array.isArray(value) ? (value as readonly Readonly<Record<string, unknown>>[]) : [];

    return items.map((item) => itemOf(spec, (leaf) => readPath(item, leaf.path), zone));
  }

  if (spec.multiple || spec.kind === 'files') {
    return Array.isArray(value) ? value : [];
  }

  switch (spec.kind) {
    case 'number':
      return typeof value === 'number' ? value : null;

    case 'boolean':
      return value === true;

    case 'date':
      return value instanceof Temporal.PlainDate ? value.toString() : '';

    case 'dateTime':
      if (value instanceof Temporal.ZonedDateTime) {
        return value.toPlainDateTime().toString(minutes);
      }

      return value instanceof Temporal.PlainDateTime ? value.toString(minutes) : '';

    case 'time':
      return value instanceof Temporal.PlainTime ? value.toString(minutes) : '';

    default:
      return typeof value === 'string' ? value : '';
  }
}

function itemOf(list: AnyFieldSpec, valueOf: (leaf: FormLeaf) => unknown, zone: string): object {
  const leaves = leavesOf(list.fields ?? {});
  const shown = leaves.map((leaf) => [leaf.path, shownValue(leaf.spec, valueOf(leaf), zone)]);

  return withoutUndefined(typedValues(leaves, Object.fromEntries(shown), zone));
}

/** An item a list has from the start, with its fields' defaults. */
const newItem = (list: AnyFieldSpec, zone: string): object => itemOf(list, (leaf) => leaf.spec.default, zone);

/** A field's value (as its picoui field has it) typed: Temporal's for dates, `undefined` while empty. */
function typedValue(spec: AnyFieldSpec, value: unknown, zone: string): unknown {
  if (spec.multiple || spec.kind === 'files' || spec.kind === 'list' || spec.kind === 'boolean') {
    return value;
  }

  const clean = cleaned(spec, value);

  if (isEmpty(clean)) {
    return undefined;
  }

  const text = String(clean);

  try {
    switch (spec.kind) {
      case 'date':
        return Temporal.PlainDate.from(text);

      case 'dateTime':
        return spec.zone ? Temporal.PlainDateTime.from(text).toZonedDateTime(zone) : Temporal.PlainDateTime.from(text);

      case 'time':
        return Temporal.PlainTime.from(text);

      default:
        return clean;
    }
  } catch {
    return undefined;
  }
}

/** The typed values of a form, a group always an object. */
function typedValues(
  leaves: readonly FormLeaf[],
  shown: Readonly<Record<string, unknown>>,
  zone: string,
): Record<string, unknown> {
  const result: Record<string, unknown> = {};

  for (const leaf of leaves) {
    const value = typedValue(leaf.spec, shown[leaf.path], zone);

    if (leaf.group === undefined) {
      // An emptied field too, as `undefined`: saved over a record's values it clears the old one.
      result[leaf.path] = value;
    } else {
      const group = (result[leaf.group.key] ??= {}) as Record<string, unknown>;
      const key = leaf.path.slice(leaf.group.key.length + 1);

      if (value !== undefined) {
        group[key] = value;
      }
    }
  }

  return result;
}

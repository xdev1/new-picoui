import type { AnyEntity, AnyFieldSpec, FieldMap } from '../api/index.js';

export { isAsked, withoutUnasked };

type Values = Readonly<Record<string, unknown>>;

// What a field has that is not asked for.
function emptyOf(field: AnyFieldSpec): unknown {
  if (field.multiple || field.kind === 'files' || field.kind === 'list') {
    return [];
  }

  return field.kind === 'boolean' ? false : field.kind === 'group' ? {} : undefined;
}

/**
 * The values without those of fields that are not asked for (`onlyIf()`), and the paths of these. In the order of the
 * fields: a condition reads the values of the fields before its own as they are by then.
 */
function withoutUnasked(
  map: FieldMap,
  given: Values,
): { readonly values: Values; readonly unasked: ReadonlySet<string> } {
  const unasked = new Set<string>();
  let values = given;

  for (const [key, field] of Object.entries(map)) {
    if (field.onlyIf?.(values) === false) {
      unasked.add(key);
      values = { ...values, [key]: emptyOf(field) };
      continue;
    }

    if (field.kind !== 'group') {
      continue;
    }

    for (const [inner, innerField] of Object.entries(field.fields ?? {})) {
      if (innerField.onlyIf?.(values) === false) {
        unasked.add(`${key}.${inner}`);
        values = { ...values, [key]: { ...(values[key] as Values | undefined), [inner]: emptyOf(innerField) } };
      }
    }
  }

  return { values, unasked };
}

/** Whether a record's field is asked for, by its path; the fields of a group that is not are not either. */
function isAsked(entity: AnyEntity, path: string, record: Values): boolean {
  const { unasked } = withoutUnasked(entity.fields, record);

  return !unasked.has(path) && !unasked.has(path.split('.')[0] ?? '');
}

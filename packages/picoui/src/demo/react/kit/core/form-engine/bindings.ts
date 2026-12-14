import type { FieldBinding } from '../../../../../main/react/index.js';
import { withoutUndefined } from '../utils.js';
import type { FormCore } from './form-core.js';
import type { FieldInfo } from './schema.js';
import { setPath } from './schema.js';
import { coerce } from './values.js';

export { bindingsOf };

/**
 * The bindings of a form's fields (the package's `FieldBinding`), nested like its schema; made on every render of
 * the form's hook. Each has the value in its field's form (`''`, `null`, `false` or `[]` while empty), the translated
 * label, the message only while it is visible, and the schema's `required` and limits.
 */
function bindingsOf(core: FormCore): Record<string, unknown> {
  const result: Record<string, unknown> = {};

  for (const info of core.store.fields) {
    setPath(result, info.path, bindingOf(core, info));
  }

  return result;
}

function bindingOf(core: FormCore, info: FieldInfo): FieldBinding<unknown> {
  const { path } = info;
  const error = core.displayed(path);
  const visible = error !== undefined && core.messageVisible(path);
  const labelKey = core.labels === undefined ? path : `${core.labels}.${path}`;

  return {
    value: shownValue(info, core.store.values[path]),
    onChange: (value: unknown) => core.change(path, coerce(info, value)),
    onBlur: () => core.blur(path),
    name: path,
    label: core.t.label(labelKey, path, core.adapter),
    error: visible ? core.t.message(error, core.adapter) : '',
    required: info.required,
    ...withoutUndefined({ min: info.min, max: info.max, minLength: info.minLength, maxLength: info.maxLength }),
  };
}

// The form's value as its field shows it: an empty one as the field's own empty value.
function shownValue(info: FieldInfo, value: unknown): unknown {
  switch (info.kind) {
    case 'string':
    case 'enum':
      return value ?? '';
    case 'number':
      return typeof value === 'number' ? value : null;
    case 'boolean':
      return value === true;
    case 'date':
      return value instanceof Date ? localDay(value) : (value ?? '');
    case 'array':
      return value ?? [];
    default:
      return value;
  }
}

const localDay = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

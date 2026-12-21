import type { FormSubmitResult, FormValidationIssue, FormValidationResult, FormValidationSchema } from './api/index.js';

export type { FieldRules, FormOutcome, FormSnapshot, FormStore, FormStoreConfig };
export { createFormStore, fieldRulesOf };

type FieldKind = 'string' | 'number' | 'boolean' | 'array' | 'other';

/** What a field must know before the user types: its kind, its start value and its rules, from the JSON Schema. */
type FieldRules = {
  readonly kind: FieldKind;
  readonly nullable: boolean;
  readonly start: unknown;
  readonly required: boolean;
  readonly minLength?: number;
  readonly maxLength?: number;
  readonly min?: number;
  readonly max?: number;
};

/** The form as it is now: a new object on every change. */
type FormSnapshot = {
  /** The values by their paths (`address.city`). */
  readonly values: ReadonlyMap<string, unknown>;
  /** The messages the fields show now, by their paths. */
  readonly errors: ReadonlyMap<string, string>;
  readonly formError: string;
  readonly submitting: boolean;
  readonly valid: boolean;
};

/** The outcome of a submit, as a dialog's form takes it (`DialogFormResult`). */
type FormOutcome = { ok: true } | { ok: false; error?: string };

type FormStoreConfig<Output> = {
  readonly schema: FormValidationSchema<unknown, Output>;
  readonly initial: unknown;
  /** Called with the checked values of a valid submit. */
  readonly onSubmit: (values: Output) => void | FormSubmitResult | Promise<void | FormSubmitResult>;
  /** The message of an empty field that must not be empty (the provider's language, asked each time). */
  readonly valueMissing: () => string;
};

type FormStore = {
  readonly fields: ReadonlyMap<string, FieldRules>;
  readonly snapshot: () => FormSnapshot;
  readonly subscribe: (listener: () => void) => () => void;
  readonly setValue: (path: string, value: unknown) => void;
  readonly blur: (path: string) => void;
  readonly submit: () => Promise<FormOutcome>;
  readonly reset: () => void;
  readonly isDirty: () => boolean;
  /** The texts again (the language changed). */
  readonly refresh: () => void;
};

// An issue of an empty text or number that must not be empty: its message is ours (`valueMissing`), not the schema's
// (a list's and a box's are the schema's: `min(1, …)`, `literal(true, …)`).
const missingValue = Symbol('missing');

// The limits that mean none (a JavaScript number's own, e.g. `z.int()`'s).
const isBounded = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value) && Math.abs(value) < Number.MAX_SAFE_INTEGER;

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const rulesCache = new WeakMap<object, ReadonlyMap<string, FieldRules>>();

/** The fields of a schema (its leaves, nested objects by their paths) with their rules, from its JSON Schema. */
function fieldRulesOf(schema: FormValidationSchema): ReadonlyMap<string, FieldRules> {
  let fields = rulesCache.get(schema);

  if (fields === undefined) {
    const json = schema['~standard'].jsonSchema.input({ target: 'draft-2020-12' });
    const collected = new Map<string, FieldRules>();

    collect(json, '', true, collected);
    fields = collected;
    rulesCache.set(schema, fields);
  }

  return fields;
}

function collect(
  json: Record<string, unknown>,
  prefix: string,
  required: boolean,
  into: Map<string, FieldRules>,
): void {
  const properties = isObject(json['properties']) ? json['properties'] : {};
  const requiredKeys = Array.isArray(json['required']) ? json['required'] : [];

  for (const [key, property] of Object.entries(properties)) {
    if (!isObject(property)) {
      continue;
    }

    const path = prefix === '' ? key : `${prefix}.${key}`;
    const listed = required && requiredKeys.includes(key);
    const { schema, nullable } = withoutNull(property);

    if (schema['type'] === 'object' && isObject(schema['properties'])) {
      collect(schema, path, listed && !nullable, into);
    } else {
      into.set(path, leafRules(schema, listed, nullable));
    }
  }
}

// A value that may be `null` (`anyOf` of it and `null`, or a `type` list with `null`): the other one, and that it may.
function withoutNull(json: Record<string, unknown>): { schema: Record<string, unknown>; nullable: boolean } {
  const variants = json['anyOf'] ?? json['oneOf'];

  if (Array.isArray(variants)) {
    const others = variants.filter((variant) => isObject(variant) && variant['type'] !== 'null');

    if (others.length === 1 && others.length < variants.length) {
      const [other] = others as Record<string, unknown>[];

      return { schema: 'default' in json ? { ...other, default: json['default'] } : other!, nullable: true };
    }
  }

  const type = json['type'];

  if (Array.isArray(type) && type.includes('null')) {
    const types = type.filter((each) => each !== 'null');

    return { schema: { ...json, type: types.length === 1 ? types[0] : types }, nullable: true };
  }

  return { schema: json, nullable: false };
}

function kindOf(json: Record<string, unknown>): FieldKind {
  const type = json['type'];
  const values = json['enum'];

  if (type === 'string' || (Array.isArray(values) && values.every((value) => typeof value === 'string'))) {
    return 'string';
  }

  if (type === 'number' || type === 'integer') {
    return 'number';
  }

  if (type === 'boolean') {
    return 'boolean';
  }

  return type === 'array' ? 'array' : 'other';
}

// The empty value of a field of a kind: what the field gives while it is empty.
function emptyOf(kind: FieldKind): unknown {
  switch (kind) {
    case 'string':
      return '';
    case 'number':
      return null;
    case 'boolean':
      return false;
    case 'array':
      return [];
    default:
      return undefined;
  }
}

// A string or a number must not be empty when the schema lists it as required (and it is no `null`); a boolean must be
// `true` (`z.literal(true)`), a list must have items (`minItems`). Each with its limits.
function leafRules(json: Record<string, unknown>, listed: boolean, nullable: boolean): FieldRules {
  const kind = kindOf(json);
  const start = 'default' in json ? json['default'] : emptyOf(kind);
  const minLength = isBounded(json['minLength']) && json['minLength'] > 0 ? json['minLength'] : undefined;
  const minItems = isBounded(json['minItems']) ? json['minItems'] : 0;

  switch (kind) {
    case 'string':
      return {
        kind,
        nullable,
        start,
        required: (listed && !nullable) || minLength !== undefined,
        ...(minLength === undefined ? {} : { minLength }),
        ...(isBounded(json['maxLength']) ? { maxLength: json['maxLength'] } : {}),
      };
    case 'number':
      return {
        kind,
        nullable,
        start,
        required: listed && !nullable,
        ...(isBounded(json['minimum']) ? { min: json['minimum'] } : {}),
        ...(isBounded(json['maximum']) ? { max: json['maximum'] } : {}),
      };
    case 'boolean':
      return { kind, nullable, start, required: json['const'] === true };
    case 'array':
      return { kind, nullable, start, required: minItems >= 1 };
    default:
      return { kind, nullable, start, required: listed && !nullable };
  }
}

// A field's value as the schema gets it: an empty string, and an empty number that may not be `null`, are left out
// (so `optional()` accepts them, and a required one is missing).
function inputOf(rules: FieldRules, value: unknown): unknown {
  if (rules.kind === 'string' && value === '') {
    return undefined;
  }

  if (rules.kind === 'number' && value === null && !rules.nullable) {
    return undefined;
  }

  return value;
}

function isEmpty(value: unknown): boolean {
  return value === undefined || value === null || value === '' || (Array.isArray(value) && value.length === 0);
}

function sameValue(a: unknown, b: unknown): boolean {
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every((each, index) => Object.is(each, b[index]));
  }

  return Object.is(a, b) || (isEmpty(a) && isEmpty(b) && !Array.isArray(a) && !Array.isArray(b));
}

function valueAt(values: unknown, path: string): unknown {
  let current = values;

  for (const key of path.split('.')) {
    if (!isObject(current)) {
      return undefined;
    }

    current = current[key];
  }

  return current;
}

function setAt(values: Record<string, unknown>, path: string, value: unknown): void {
  const keys = path.split('.');
  const last = keys.pop()!;
  let current = values;

  for (const key of keys) {
    const next = current[key];

    current = isObject(next) ? next : (current[key] = {});
  }

  if (value !== undefined) {
    current[last] = value;
  }
}

function pathOf(issue: FormValidationIssue): string {
  return (issue.path ?? []).map((key) => String(typeof key === 'object' ? key.key : key)).join('.');
}

/**
 * A form's state on a schema: its values, its messages (by the user-invalid rule: after the user left a field they
 * changed, or after a submit; then following the value), the server's messages, and the submit. Without a framework:
 * a framework's hook renders its snapshot.
 */
function createFormStore<Output>(config: FormStoreConfig<Output>): FormStore {
  const { schema } = config;
  const fields = fieldRulesOf(schema);
  const start = new Map<string, unknown>();

  for (const [path, rules] of fields) {
    const initial = valueAt(config.initial, path);

    start.set(path, initial === undefined ? rules.start : initial);
  }

  const values = new Map(start);
  const listeners = new Set<() => void>();
  // The schema's messages, by path; `missingValue` for an empty field that must not be.
  let issues = new Map<string, string | typeof missingValue>();
  let formIssue = '';
  let valid = false;
  let validation = 0;
  let checked: Promise<FormValidationResult<Output>> | undefined;
  const changed = new Set<string>();
  const shown = new Set<string>();
  const serverErrors = new Map<string, string>();
  let serverError = '';
  let submitted = false;
  let submitting = false;
  let current = makeSnapshot();

  function makeSnapshot(): FormSnapshot {
    const errors = new Map<string, string>();

    for (const path of fields.keys()) {
      const server = serverErrors.get(path);
      const issue = shown.has(path) ? issues.get(path) : undefined;
      const message = server ?? (issue === missingValue ? config.valueMissing() : issue);

      if (message !== undefined && message !== '') {
        errors.set(path, message);
      }
    }

    return {
      values: new Map(values),
      errors,
      formError: serverError || (submitted ? formIssue : ''),
      submitting,
      valid,
    };
  }

  function emit(): void {
    current = makeSnapshot();
    listeners.forEach((listener) => listener());
  }

  // Checks the values as they are now; an older check that ends later changes nothing.
  function validate(): Promise<FormValidationResult<Output>> {
    const version = ++validation;
    const input: Record<string, unknown> = {};

    for (const [path, rules] of fields) {
      setAt(input, path, inputOf(rules, values.get(path)));
    }

    const result = Promise.resolve(schema['~standard'].validate(input)).then((result) => {
      if (version === validation) {
        apply(result);
      }

      return result;
    });

    checked = result;

    return result;
  }

  function apply(result: FormValidationResult<Output>): void {
    const next = new Map<string, string | typeof missingValue>();
    let nextFormIssue = '';

    for (const issue of result.issues ?? []) {
      const path = pathOf(issue);
      const rules = fields.get(path);

      if (rules === undefined) {
        nextFormIssue ||= issue.message;
      } else if (!next.has(path)) {
        const missing = rules.required && (rules.kind === 'string' || rules.kind === 'number')
          && isEmpty(values.get(path));

        next.set(path, missing ? missingValue : issue.message);
      }
    }

    issues = next;
    formIssue = nextFormIssue;
    valid = result.issues === undefined;
    emit();
  }

  // The latest check (a change during a check starts another one).
  async function latest(): Promise<FormValidationResult<Output>> {
    let result: FormValidationResult<Output>;
    let promise: Promise<FormValidationResult<Output>> | undefined;

    do {
      promise = checked;
      result = await promise!;
    } while (promise !== checked);

    return result;
  }

  async function submit(): Promise<FormOutcome> {
    if (submitting) {
      return { ok: false };
    }

    submitted = true;
    serverError = '';
    fields.forEach((_rules, path) => shown.add(path));
    emit();

    const result = await latest();

    if (result.issues !== undefined) {
      return { ok: false };
    }

    submitting = true;
    emit();

    try {
      const answer = await config.onSubmit(result.value);
      const fieldErrors = Object.entries(answer?.fieldErrors ?? {});

      for (const [path, message] of fieldErrors) {
        if (fields.has(path)) {
          serverErrors.set(path, message);
        } else {
          serverError ||= message;
        }
      }

      serverError ||= answer?.formError ?? '';

      return fieldErrors.length === 0 && serverError === ''
        ? { ok: true }
        : { ok: false, ...(serverError === '' ? {} : { error: serverError }) };
    } catch (error) {
      serverError = error instanceof Error ? error.message : String(error);

      return { ok: false, error: serverError };
    } finally {
      submitting = false;
      emit();
    }
  }

  void validate();

  return {
    fields,
    snapshot: () => current,
    subscribe: (listener) => {
      listeners.add(listener);

      return () => listeners.delete(listener);
    },
    setValue: (path, value) => {
      if (!fields.has(path) || sameValue(values.get(path), value)) {
        return;
      }

      values.set(path, value);
      changed.add(path);
      serverErrors.delete(path);
      emit();
      void validate();
    },
    blur: (path) => {
      if (changed.has(path) && !shown.has(path)) {
        shown.add(path);
        emit();
      }
    },
    submit,
    reset: () => {
      start.forEach((value, path) => values.set(path, value));
      changed.clear();
      shown.clear();
      serverErrors.clear();
      serverError = '';
      submitted = false;
      emit();
      void validate();
    },
    isDirty: () => [...fields.keys()].some((path) => !sameValue(values.get(path), start.get(path))),
    refresh: emit,
  };
}

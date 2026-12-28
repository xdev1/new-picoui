import type { FieldMessage } from '../api/index.js';
import { withoutUnasked } from '../shared/conditions.js';
import { readPath, sameValue } from '../shared/values.js';
import type { FormLeaf } from './leaves.js';
import { checkLeaf, mapOf, newItem, shownValue, typedValues } from './leaves.js';

export type { FormCore, Values };
export { createFormCore };

type Listener = () => void;

type Values = Readonly<Record<string, unknown>>;

/**
 * A form's state, without React: the fields' values as their picoui fields have them, their messages, and who
 * listens. Messages show like the browser's `:user-invalid`: a field the user has left (or a submitted form) is marked
 * at once, while typing too; a field that turns invalid while being edited gets its message only when left. A message
 * of the backend shows until its field is changed.
 */
type FormCore = {
  readonly leaves: readonly FormLeaf[];
  subscribe(listener: Listener): () => void;
  /** Changes with every change of the state. */
  version(): number;
  value(path: string): unknown;
  /** Whether a field is asked for (`onlyIf()`), by the values of the moment. */
  asked(path: string): boolean;
  change(path: string, value: unknown): void;
  blur(path: string): void;
  /** The message the user sees, and whether its text shows (else the field is only marked). */
  message(path: string): { readonly message: FieldMessage; readonly visible: boolean } | undefined;
  /** The message of the whole form (the backend's). */
  formMessage(): FieldMessage | undefined;
  valid(): boolean;
  /** Whether a value differs from its initial one (a value changed back does not count). */
  changed(): boolean;
  /**
   * The typed values: Temporal's for dates, a group an object, `undefined` for an empty field; of a field that is not
   * asked for its empty value.
   */
  typed(): Record<string, unknown>;
  /** A submit: every message shows; whether the form is valid. The first invalid field's path, if any. */
  attempt(): { readonly valid: boolean; readonly first?: string };
  /** The backend's messages, by field path and for the whole form. */
  refuse(fields: Readonly<Record<string, FieldMessage>>, form?: FieldMessage): void;
  submitting(): boolean;
  setSubmitting(submitting: boolean): void;
  reset(): void;
};

/**
 * A form's state. Its start values: `initial`'s, and the fields' defaults where it has none and is `fresh`; an edited
 * record (it has an `id`) keeps its empty fields.
 */
function createFormCore(
  leaves: readonly FormLeaf[],
  initial: Values,
  zone: string,
  fresh = !('id' in initial),
): FormCore {
  const map = mapOf(leaves);
  const startOf = (leaf: FormLeaf) => {
    const given = readPath(initial, leaf.path);

    const value = shownValue(leaf.spec, given === undefined && fresh ? leaf.spec.default : given, zone);

    // The items a list has at least are there from the start.
    return leaf.spec.kind === 'list' && fresh && (value as readonly unknown[]).length === 0
      ? Array.from({ length: leaf.spec.minItems ?? 0 }, () => newItem(leaf.spec, zone))
      : value;
  };
  const start = Object.fromEntries(leaves.map((leaf) => [leaf.path, startOf(leaf)]));
  let values: Record<string, unknown> = { ...start };
  let unasked: ReadonlySet<string> = new Set();
  let typed: Record<string, unknown> = {};
  const errors = new Map<string, FieldMessage>();
  const server = new Map<string, FieldMessage>();
  const shown = new Set<string>();
  const quiet = new Set<string>();
  const dirty = new Set<string>();
  const listeners = new Set<Listener>();
  let formError: FieldMessage | undefined;
  let busy = false;
  let count = 0;

  const asked = (path: string) => !unasked.has(path) && !unasked.has(path.split('.')[0] ?? '');

  const validate = () => {
    errors.clear();

    // The conditions and the app's checks read the start's other values too (a new record's parent).
    const all = withoutUnasked(map, { ...initial, ...typedValues(leaves, values, zone) });

    unasked = all.unasked;
    typed = Object.fromEntries(Object.keys(map).map((key) => [key, all.values[key]]));

    for (const leaf of leaves.filter(({ path }) => asked(path))) {
      const message = checkLeaf(leaf, values, () => all.values, leaves);

      if (message !== undefined) {
        errors.set(leaf.path, message);
      }
    }
  };

  const displayed = (path: string) => server.get(path) ?? (shown.has(path) ? errors.get(path) : undefined);

  const commit = (mutate: () => void) => {
    mutate();
    count++;
    listeners.forEach((listener) => listener());
  };

  validate();

  const core: FormCore = {
    leaves,
    subscribe(listener) {
      listeners.add(listener);

      return () => listeners.delete(listener);
    },
    version: () => count,
    value: (path) => values[path],
    asked,
    change(path, value) {
      commit(() => {
        const before = displayed(path);

        values = { ...values, [path]: value };
        dirty.add(path);
        server.delete(path);
        formError = undefined;
        validate();

        if (displayed(path) === undefined) {
          quiet.delete(path);
        } else if (before === undefined) {
          quiet.add(path);
        }
      });
    },
    blur(path) {
      if (dirty.has(path)) {
        commit(() => {
          shown.add(path);
          quiet.delete(path);
        });
      }
    },
    message(path) {
      const message = displayed(path);

      return message === undefined ? undefined : { message, visible: server.has(path) || !quiet.has(path) };
    },
    formMessage: () => formError,
    valid: () => errors.size === 0,
    changed: () => leaves.some(({ path }) => asked(path) && !sameValue(values[path], start[path])),
    typed: () => typed,
    attempt() {
      commit(() => {
        leaves.forEach((leaf) => shown.add(leaf.path));
        quiet.clear();
        server.clear();
        formError = undefined;
      });

      const first = leaves.find((leaf) => errors.has(leaf.path))?.path;

      return first === undefined ? { valid: true } : { valid: false, first };
    },
    refuse(fields, form) {
      commit(() => {
        for (const [path, message] of Object.entries(fields)) {
          server.set(path, message);
          shown.add(path);
        }

        formError = form;
      });
    },
    submitting: () => busy,
    setSubmitting(submitting) {
      commit(() => {
        busy = submitting;
      });
    },
    reset() {
      commit(() => {
        values = { ...start };
        server.clear();
        shown.clear();
        quiet.clear();
        dirty.clear();
        formError = undefined;
        validate();
      });
    },
  };

  return core;
}

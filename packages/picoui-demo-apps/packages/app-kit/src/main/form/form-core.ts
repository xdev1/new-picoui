import type { FieldMessage } from '../api/index.js';
import { readPath, sameValue } from '../shared/values.js';
import type { FormLeaf } from './leaves.js';
import { checkLeaf, shownValue, typedValues } from './leaves.js';

export type { FormCore };
export { createFormCore };

type Listener = () => void;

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
  change(path: string, value: unknown): void;
  blur(path: string): void;
  /** The message the user sees, and whether its text shows (else the field is only marked). */
  message(path: string): { readonly message: FieldMessage; readonly visible: boolean } | undefined;
  /** The message of the whole form (the backend's). */
  formMessage(): FieldMessage | undefined;
  valid(): boolean;
  /** Whether a value differs from its initial one (a value changed back does not count). */
  changed(): boolean;
  /** The typed values (Temporal's for dates, a group an object, nothing for an empty field). */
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
 * A form's state. Its start values: `initial`'s, and the fields' defaults where it has none, unless it is a record (it
 * has an `id`): an edited record keeps its empty fields.
 */
function createFormCore(
  leaves: readonly FormLeaf[],
  initial: Readonly<Record<string, unknown>>,
  zone: string,
): FormCore {
  const fresh = !('id' in initial);
  const startOf = (leaf: FormLeaf) => {
    const given = readPath(initial, leaf.path);

    return shownValue(leaf.spec, given === undefined && fresh ? leaf.spec.default : given);
  };
  const start = Object.fromEntries(leaves.map((leaf) => [leaf.path, startOf(leaf)]));
  let values: Record<string, unknown> = { ...start };
  const errors = new Map<string, FieldMessage>();
  const server = new Map<string, FieldMessage>();
  const shown = new Set<string>();
  const quiet = new Set<string>();
  const dirty = new Set<string>();
  const listeners = new Set<Listener>();
  let formError: FieldMessage | undefined;
  let busy = false;
  let count = 0;

  const typed = () => typedValues(leaves, values, zone);

  const validate = () => {
    errors.clear();

    let cache: Record<string, unknown> | undefined;
    const lazy = () => (cache ??= typed());

    for (const leaf of leaves) {
      const message = checkLeaf(leaf, values, lazy, leaves);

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
    changed: () => leaves.some((leaf) => !sameValue(values[leaf.path], start[leaf.path])),
    typed,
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

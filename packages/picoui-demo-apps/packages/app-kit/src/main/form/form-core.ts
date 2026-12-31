import type { Problem, WriteError } from 'domain-spec';
import { sameValue, startOf } from 'domain-spec/reading';

import { shownValue, typedValue } from '../value/shown-value.js';
import type { Place, Values } from './places.js';
import { valueIn } from './places.js';

export type { Failure, FormCore, FormCoreOptions };
export { createFormCore };

type Listener = () => void;

/** Why it was not saved, in one message for the whole form; `failed`: the network, a bug. */
type Failure = WriteError | 'failed';

/**
 * A form's state: the fields' values as their picoui fields have them, by the places' paths, and what is wrong with them.
 *
 * Messages show like the browser's `:user-invalid`: a field the user has left (or a submitted form) is marked at once,
 * while typing too; a field that turns invalid while it is edited gets its message only when it is left. One of the
 * server shows until its field is changed.
 */
type FormCore = {
  readonly places: readonly Place[];
  subscribe(listener: Listener): () => void;
  /** Changes with every change of the state. */
  version(): number;
  value(path: string): unknown;
  /** Whether a field is asked for: one of a state only in that state. */
  asked(path: string): boolean;
  change(path: string, value: unknown): void;
  blur(path: string): void;
  /** What is wrong as the user sees it, and whether its text shows (else the field is only marked). */
  message(path: string): { readonly problem: Problem; readonly isVisible: boolean } | undefined;
  /** What is wrong with fields that have no place in the form. */
  strays(): readonly Problem[];
  valid(): boolean;
  /** Whether a value differs from its start (one that was changed back does not count). */
  changed(): boolean;
  /** The typed values by the record's fields, an empty one `undefined`. */
  values(): Values;
  /** The names of the record's fields with another value than at the start. */
  changedNames(): readonly string[];
  /** A submit: every message shows; whether the form is valid. */
  attempt(): boolean;
  /** The server's messages; gives those of fields that have no place in the form. */
  refuse(problems: readonly Problem[]): readonly Problem[];
  submitting(): boolean;
  setSubmitting(submitting: boolean): void;
  /** The form's own message, until the next submit. */
  failure(): Failure | undefined;
  fail(failure: Failure): void;
};

type FormCoreOptions = {
  readonly places: readonly Place[];
  /** The start values: a record's, or some a new one gets. */
  readonly start: Values;
  /** A new one starts with the fields' defaults. */
  readonly isNew: boolean;
  /** What is wrong with the values, those of the start among them. */
  readonly check: (values: Values) => readonly Problem[];
  /** The defaults of whole fields (a state's), by their names. */
  readonly defaults?: Values;
  /** The business's day, for a field that starts with it. */
  readonly today: () => Temporal.PlainDate;
};

function createFormCore({ places, start, isNew, check, defaults = {}, today }: FormCoreOptions): FormCore {
  const first: Values = isNew ? { ...defaults, ...start } : start;
  const byPath = new Map(places.map((place) => [place.path, place]));
  const initial = Object.fromEntries(places.map((place) => {
    const given = valueIn(first, place);

    // A state the record is not in starts with its fields' defaults too.
    const isFresh = isNew || (place.state !== undefined && (first[place.top] as Values)?.['is'] !== place.state);

    return [place.path, shownValue(place.field, given === undefined && isFresh ? startOf(place.field, today) : given)];
  }));
  const tops = [...new Set(places.map(({ top }) => top))];

  let shown: Values = initial;
  let typed: Values = {};
  let strays: readonly Problem[] = [];
  let isSubmitting = false;
  let failed: Failure | undefined;
  let count = 0;

  const problems = new Map<string, Problem>();
  const refused = new Map<string, Problem>();
  const left = new Set<string>();
  const quiet = new Set<string>();
  const dirty = new Set<string>();
  const listeners = new Set<Listener>();

  const stateOf = (top: string, values = shown) => values[`${top}.is`];

  const isAsked = ({ top, inner, state, field }: Place) => {
    if (state !== undefined) {
      return stateOf(top) === state;
    }

    // A file's name, once there is one.
    return inner === undefined || !byPath.has(top) || field.kind === 'file' || shown[top] !== undefined;
  };

  // The record's field with what the form has of it.
  const topValue = (top: string, values: Values): unknown => {
    const own = places.filter((place) => place.top === top);
    const [whole] = own;

    if (whole === undefined || (own.length === 1 && whole.inner === undefined)) {
      return whole && typedValue(whole.field, values[whole.path]);
    }

    const state = stateOf(top, values);

    if (state === '') {
      return undefined;
    }

    const file = whole.field.kind === 'file' ? values[top] as Values | undefined : undefined;

    if (whole.field.kind === 'file' && file === undefined) {
      return undefined;
    }

    const before = first[top] as Values | undefined;
    // What the form does not show of it stays.
    const kept = file ?? (state === undefined || before?.['is'] === state ? before : undefined);
    const inner = own
      .filter((place) => place.inner !== undefined && (place.state === undefined || place.state === state))
      .map((place) => [place.inner, typedValue(place.field, values[place.path])]);

    return withoutEmpty({ ...kept, ...Object.fromEntries(inner) });
  };

  // The place of a problem, which names a state's field without the state.
  const placeOf = ({ field }: Problem): Place | undefined => {
    const [top = '', ...rest] = field.split('.');
    const state = stateOf(top);

    return byPath.get(
      state === undefined ? field : [top, ...(rest.length === 0 ? ['is'] : [state, ...rest])].join('.'),
    );
  };

  const validate = () => {
    typed = Object.fromEntries(tops.map((top) => [top, topValue(top, shown)]));
    problems.clear();

    const all = check({ ...first, ...typed });

    for (const problem of all) {
      const place = placeOf(problem);

      if (place !== undefined && !problems.has(place.path)) {
        problems.set(place.path, problem);
      }
    }

    strays = all.filter((problem) => placeOf(problem) === undefined);
  };

  const displayed = (path: string) => refused.get(path) ?? (left.has(path) ? problems.get(path) : undefined);

  const commit = (mutate: () => void) => {
    mutate();
    count++;
    listeners.forEach((listener) => listener());
  };

  validate();

  return {
    places,
    subscribe: (listener) => {
      listeners.add(listener);

      return () => void listeners.delete(listener);
    },
    version: () => count,
    value: (path) => shown[path],
    asked: (path) => {
      const place = byPath.get(path);

      return place !== undefined && isAsked(place);
    },
    change: (path, value) =>
      commit(() => {
        const before = displayed(path);
        const nameOfFile = `${path}.name`;

        shown = {
          ...shown,
          [path]: value,
          // Another file has another name.
          ...(byPath.get(path)?.field.kind === 'file' && byPath.has(nameOfFile)
            ? { [nameOfFile]: (value as Values | undefined)?.['name'] ?? '' }
            : {}),
        };
        dirty.add(path);
        refused.delete(path);
        validate();

        if (displayed(path) === undefined) {
          quiet.delete(path);
        } else if (before === undefined) {
          quiet.add(path);
        }
      }),
    blur: (path) => {
      if (dirty.has(path)) {
        commit(() => {
          left.add(path);
          quiet.delete(path);
        });
      }
    },
    message: (path) => {
      const problem = displayed(path);

      return problem === undefined ? undefined : { problem, isVisible: refused.has(path) || !quiet.has(path) };
    },
    strays: () => strays,
    valid: () => problems.size + strays.length === 0,
    changed: () => places.some((place) => isAsked(place) && !sameValue(shown[place.path], initial[place.path])),
    values: () => typed,
    changedNames: () => tops.filter((top) => !sameValue(topValue(top, initial), typed[top])),
    attempt: () => {
      commit(() => {
        places.forEach(({ path }) => left.add(path));
        quiet.clear();
        refused.clear();
        failed = undefined;
      });

      return problems.size + strays.length === 0;
    },
    refuse: (all) => {
      commit(() => {
        for (const problem of all) {
          const place = placeOf(problem);

          if (place !== undefined) {
            refused.set(place.path, problem);
          }
        }
      });

      return all.filter((problem) => placeOf(problem) === undefined);
    },
    submitting: () => isSubmitting,
    setSubmitting: (submitting) =>
      commit(() => {
        isSubmitting = submitting;
      }),
    failure: () => failed,
    fail: (failure) =>
      commit(() => {
        failed = failure;
      }),
  };
}

const withoutEmpty = (values: Values): Values =>
  Object.fromEntries(Object.entries(values).filter(([, value]) => value !== undefined));

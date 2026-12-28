import type { AnyEntity, FieldMap, FieldMessage, RecordRef } from '../api/index.js';
import type { Watch } from '../data/data-cache.js';
import { DataError } from '../data/data-error.js';
import { isEntity } from '../shared/utils.js';
import { createKept } from '../shared/watching.js';
import type { KitTexts } from '../texts/texts.js';
import type { FormCore } from './form-core.js';
import { createFormCore } from './form-core.js';
import { leavesOf } from './leaves.js';

export type { FormBinding, FormModel, FormOptions, FormState, SubmitOutcome };
export { createForm, formOf, nested };

type Values = Readonly<Record<string, unknown>>;

/** A field's binding, as picoui's fields take it in every stack. */
type FormBinding<V = unknown> = {
  value: V;
  onChange: (value: V) => void;
  onBlur: () => void;
  name: string;
  label: string;
  error: string;
  required: boolean;
  min?: number;
  max?: number;
  minLength?: number;
  maxLength?: number;
};

type FormOptions = {
  /** The start values: a record's, or some of them. */
  initial?: Values | undefined;
  /** The prefix of the labels' keys (an entity's: its name). */
  labels?: string | undefined;
  /** Only these fields (by name). */
  only?: readonly string[] | undefined;
  /** Called with the checked, typed values; an error it throws shows on the fields or as the form's message. */
  submit?: ((values: Values) => unknown) | undefined;
};

/** How a submit went: done, or not (invalid, refused; `error`: the form's message). */
type SubmitOutcome = { readonly ok: true } | { readonly ok: false; readonly error?: string };

/** The form as a stack renders it; the same object while nothing of it changed. */
type FormState = {
  /** The fields' bindings by path (`address.city`). */
  readonly bindings: Readonly<Record<string, FormBinding>>;
  readonly submitting: boolean;
  /** No message, whether shown or not. */
  readonly valid: boolean;
  /** The form's message (the backend's, or a failed submit's), translated. */
  readonly formError: string | undefined;
};

/** A form of fields or of an entity, for any stack. */
type FormModel = Watch<FormState> & {
  readonly core: FormCore;
  readonly entity: AnyEntity | undefined;
  /** The prefix of the labels' keys. */
  readonly labels: string | undefined;
  /** The records its relations point to at the start. */
  readonly refs: Readonly<Record<string, readonly RecordRef[]>>;
  /** The start values, also those of fields the form does not show (a new record's parent). */
  readonly initial: Values;
  /** Other texts (another language) or another `submit`: with each render is fine. Tells no one. */
  update(texts: KitTexts, submit: FormOptions['submit']): void;
  /** Other texts alone. */
  setTexts(texts: KitTexts): void;
  /** The `<form>`, or an element in it: how the form finds its fields. Returns the function that ends it. */
  attach(element: Element | null): () => void;
  /** Checks and submits; when that fails, the first field with a message takes the focus. */
  requestSubmit(): Promise<SubmitOutcome>;
  /** The focus on the first field with a message. */
  focusInvalid(): void;
};

// The form of each binding it gave.
const forms = new WeakMap<object, FormModel>();

/** The form a binding is of, whose state has the next one of its field; `undefined` for another form engine's. */
const formOf = (binding: object): FormModel | undefined => forms.get(binding);

/**
 * A form's state in its texts: the fields' bindings, the checks of the field types and the app's (`check`), the
 * backend's messages, and the typed values for `submit`.
 */
function createForm(source: FieldMap | AnyEntity, options: FormOptions, texts: KitTexts): FormModel {
  const entity = isEntity(source) ? source : undefined;
  const initial = options.initial ?? {};
  const labels = options.labels ?? entity?.name;
  const map = entity === undefined ? (source as FieldMap) : entity.fields;
  const core = createFormCore(leavesOf(map, options.only), initial, Temporal.Now.timeZoneId());
  const elements = new Set<Element>();
  const keepState = createKept<FormState>();
  let current = { texts, submit: options.submit };

  const fields = () => {
    const element = [...elements].map((each) => each.closest('form')).find((each) => each !== null);

    return [...(element?.elements ?? [])] as HTMLInputElement[];
  };

  // The field of a path, by its name among the form's elements.
  const focus = (path: string | undefined) => fields().find((each) => each.name === path)?.focus();

  const focusInvalid = () => focus(core.leaves.find((leaf) => core.message(leaf.path) !== undefined)?.path);

  const form: FormModel = {
    core,
    entity,
    labels,
    refs: (initial as { refs?: Readonly<Record<string, readonly RecordRef[]>> }).refs ?? {},
    initial,
    subscribe: core.subscribe,
    state: () =>
      keepState([core.version(), current.texts], () => {
        const formMessage = core.formMessage();
        const bindings = bindingsOf(core, current.texts, labels);

        Object.values(bindings).forEach((binding) => forms.set(binding, form));

        return {
          bindings,
          submitting: core.submitting(),
          valid: core.valid(),
          formError: formMessage === undefined ? undefined : current.texts.message(formMessage),
        };
      }),
    update: (nextTexts, submit) => {
      current = { texts: nextTexts, submit };
    },
    setTexts: (nextTexts) => {
      current = { ...current, texts: nextTexts };
    },
    attach: (element) => {
      if (element !== null) {
        elements.add(element);
      }

      return () => {
        elements.delete(element as Element);
      };
    },
    focusInvalid,
    requestSubmit: async () => {
      if (core.submitting()) {
        return { ok: false };
      }

      // A bad input is the field's own (a text that is no number, an upload not done): no check knows of it.
      const bad = fields().find((each) => each.validity?.badInput === true);

      if (bad !== undefined) {
        bad.reportValidity();

        return { ok: false };
      }

      const { valid, first } = core.attempt();

      if (!valid) {
        focus(first);

        return { ok: false };
      }

      core.setSubmitting(true);

      try {
        await current.submit?.(core.typed());

        return { ok: true };
      } catch (error) {
        const { fields: refused, form } = refusalOf(error, core);

        core.refuse(refused, form);
        focusInvalid();

        return form === undefined ? { ok: false } : { ok: false, error: current.texts.message(form) };
      } finally {
        core.setSubmitting(false);
      }
    },
  };

  return form;
}

// The bindings of the fields by path: the value as the field has it, the label, the message while it shows.
function bindingsOf(core: FormCore, texts: KitTexts, labels: string | undefined): Record<string, FormBinding> {
  return Object.fromEntries(
    core.leaves.map((leaf) => {
      const shown = core.message(leaf.path);
      const { spec } = leaf;
      const binding: FormBinding = {
        value: core.value(leaf.path),
        onChange: (value) => core.change(leaf.path, value),
        onBlur: () => core.blur(leaf.path),
        name: leaf.path,
        label: labels === undefined ? texts.label(leaf.path) : texts.label(labels, leaf.path),
        error: shown?.visible === true ? texts.message(shown.message) : '',
        required: spec.presence === 'required' && (leaf.group === undefined || leaf.group.spec.requiredGroup === true),
        ...(spec.min === undefined ? {} : { min: spec.min }),
        ...(spec.max === undefined ? {} : { max: spec.max }),
        ...(spec.minLength === undefined ? {} : { minLength: spec.minLength }),
        ...(spec.maxLength === undefined ? {} : { maxLength: spec.maxLength }),
      };

      return [leaf.path, binding];
    }),
  );
}

/** The bindings nested like the fields: a group's under its name. */
function nested(bindings: Readonly<Record<string, unknown>>): Record<string, unknown> {
  const result: Record<string, unknown> = {};

  for (const [path, binding] of Object.entries(bindings)) {
    const [head = '', tail] = path.split('.', 2);

    if (tail === undefined) {
      result[head] = binding;
    } else {
      ((result[head] ??= {}) as Record<string, unknown>)[tail] = binding;
    }
  }

  return result;
}

// The messages of a failed submit: a `DataError`'s on its fields (one the form does not show for the whole form),
// another error as the general message.
function refusalOf(
  error: unknown,
  core: FormCore,
): { fields: Readonly<Record<string, FieldMessage>>; form?: FieldMessage } {
  if (!(error instanceof DataError)) {
    console.error(error);

    return { fields: {}, form: { key: 'failed' } };
  }

  const paths = new Set(core.leaves.map((leaf) => leaf.path));
  const shown = Object.fromEntries(Object.entries(error.fields).filter(([path]) => paths.has(path)));
  const hidden = Object.entries(error.fields).find(([path]) => !paths.has(path))?.[1];
  const form = error.detail ?? hidden ?? (error.kind === 'invalid' ? undefined : { key: error.kind });

  return form === undefined ? { fields: shown } : { fields: shown, form };
}

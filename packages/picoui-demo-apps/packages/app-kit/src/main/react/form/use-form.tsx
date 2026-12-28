import type { FormEvent, ReactElement, ReactNode } from 'react';
import { useRef, useState, useSyncExternalStore } from 'react';

import type { FieldBinding } from 'picoui/react';
import { DialogForm as UiDialogForm } from 'picoui/react';

import type { AnyEntity, FieldMap, FieldMessage, RecordRef, ValuesOf } from '../../api/index.js';
import { DataError } from '../../data/data-error.js';
import type { FormCore } from '../../form/form-core.js';
import { createFormCore } from '../../form/form-core.js';
import { leavesOf } from '../../form/leaves.js';
import { isEntity } from '../../shared/utils.js';
import type { KitTexts } from '../../texts/texts.js';
import type {
  FieldsOf,
  FormBindings,
  FormProps,
  FormSource,
  SubmitOutcome,
  UseFormOptions,
  UseFormResult,
} from '../api/index.js';
import { useKitTexts } from '../texts/use-kit-texts.js';

export type { FormInternals };
export { formInternals, nested, useForm };

/** What `FormFields` reads of a form: its state, its entity, its labels, the records its relations point to. */
type FormInternals = {
  readonly core: FormCore;
  readonly entity: AnyEntity | undefined;
  readonly labels: string | undefined;
  readonly refs: Readonly<Record<string, readonly RecordRef[]>>;
  /** The start values, also those of fields the form does not show (a new record's parent). */
  readonly initial: Readonly<Record<string, unknown>>;
  /** The bindings of the last render, by path. */
  bindings: Readonly<Record<string, FieldBinding<unknown>>>;
};

// By the form's props, the same object for the form's life.
const formInternals = new WeakMap<FormProps, FormInternals>();

/**
 * A form of fields or of an entity: the fields' bindings for picoui's fields, typed by the fields, the checks of the
 * field types and the app's (`check`), the backend's messages, and the typed values for `submit`. Renders again on
 * every change of the form's state and of the language.
 */
function useForm<const S extends FormSource>(
  source: S,
  options: UseFormOptions<FieldsOf<S>> = {},
): UseFormResult<FieldsOf<S>> {
  const texts = useKitTexts();
  const latest = useRef({ options, texts });

  latest.current = { options, texts };

  const [state] = useState(() => {
    const entity = isEntity(source) ? source : undefined;
    const initial = (options.initial ?? {}) as Readonly<Record<string, unknown>>;
    const map = entity === undefined ? (source as FieldMap) : entity.fields;
    const core = createFormCore(leavesOf(map, options.only), initial, Temporal.Now.timeZoneId());
    let formElement: HTMLFormElement | null = null;
    let anchor: HTMLElement | null = null;

    const elementOf = () => formElement ?? anchor?.closest('form') ?? null;

    // The field of a path, by its name among the form's elements.
    const focus = (path: string | undefined) => {
      const element = [...(elementOf()?.elements ?? [])].find((each) => (each as HTMLInputElement).name === path);

      (element as HTMLElement | undefined)?.focus();
    };

    async function requestSubmit(): Promise<SubmitOutcome> {
      if (core.submitting()) {
        return { ok: false };
      }

      // A bad input is the field's own (a text that is no number, an upload not done): no check knows of it.
      const bad = [...(elementOf()?.elements ?? [])].find((each) =>
        (each as HTMLInputElement).validity?.badInput === true
      );

      if (bad !== undefined) {
        (bad as HTMLInputElement).reportValidity();

        return { ok: false };
      }

      const { valid, first } = core.attempt();

      if (!valid) {
        focus(first);

        return { ok: false };
      }

      core.setSubmitting(true);

      try {
        await latest.current.options.submit?.(core.typed() as ValuesOf<FieldsOf<S>>);

        return { ok: true };
      } catch (error) {
        const { fields, form } = refusalOf(error, core);

        core.refuse(fields, form);
        focus(Object.keys(fields)[0]);

        return form === undefined ? { ok: false } : { ok: false, error: latest.current.texts.message(form) };
      } finally {
        core.setSubmitting(false);
      }
    }

    const form: FormProps = Object.freeze({
      noValidate: true,
      onSubmit: (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        void requestSubmit();
      },
      ref: (element: HTMLFormElement | null) => {
        formElement = element;
      },
    });

    // The same component on every render: the dialog's own `<form>` around it; its anchor finds that form.
    function DialogForm({ children }: { children?: ReactNode }): ReactElement {
      return (
        <UiDialogForm confirm={requestSubmit} dirty={core.changed}>
          <span
            hidden
            ref={(element) => {
              anchor = element;
            }}
          />
          {children}
        </UiDialogForm>
      );
    }

    const refs = (initial as { refs?: Readonly<Record<string, readonly RecordRef[]>> }).refs ?? {};

    formInternals.set(form, { core, entity, labels: options.labels ?? entity?.name, refs, initial, bindings: {} });

    return { core, form, DialogForm, requestSubmit };
  });

  const { core, form } = state;

  useSyncExternalStore(core.subscribe, core.version, core.version);

  const internals = formInternals.get(form);
  const bindings = bindingsOf(core, texts, internals?.labels);

  if (internals !== undefined) {
    internals.bindings = bindings;
  }

  const formMessage = core.formMessage();

  return {
    form,
    field: nested(bindings) as FormBindings<FieldsOf<S>>,
    DialogForm: state.DialogForm,
    submitting: core.submitting(),
    valid: core.valid(),
    formError: formMessage === undefined ? undefined : texts.message(formMessage),
    reset: core.reset,
    requestSubmit: state.requestSubmit,
    isDirty: core.changed,
    values: () => (core.valid() ? (core.typed() as ValuesOf<FieldsOf<S>>) : undefined),
  };
}

// The bindings of the fields by path: the value as the field has it, the label, the message while it shows.
function bindingsOf(
  core: FormCore,
  texts: KitTexts,
  labels: string | undefined,
): Record<string, FieldBinding<unknown>> {
  return Object.fromEntries(
    core.leaves.map((leaf) => {
      const shown = core.message(leaf.path);
      const { spec } = leaf;
      const binding: FieldBinding<unknown> = {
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

// The bindings nested like the fields: a group's under its name.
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

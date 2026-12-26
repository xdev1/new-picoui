import type { FormEvent } from 'react';
import { useContext, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';

import { focusRevealed } from '../components/shared/reveal.js';
import { createLocalizer } from '../components/shared/texts.js';
import { UiConfigLink } from '../components/shared/ui-config.js';
import { assignProvider } from '../components/shared/ui-context.js';
import type { DialogFormResult, FormValidationSchema, FormValidationSchemaInput } from '../wrappers/api/index.js';
import type { FormSnapshot, FormStore } from '../wrappers/form-validation.js';
import { createFormStore } from '../wrappers/form-validation.js';
import type {
  FieldBinding,
  FormValidation,
  FormValidationFields,
  FormValidationProps,
  UseFormValidationOptions,
} from './api/index.js';
import { ProviderContext } from './ui-config-context.js';

export { useFormValidation };

// What stays from render to render: the store, the link to the provider, and the functions the form gives.
type FormKeeper = {
  store: FormStore;
  link: UiConfigLink;
  form: HTMLFormElement | null;
  // Who waits for the next commit (a submit that focuses the first invalid field once it shows).
  commits: (() => void)[];
  props: FormValidationProps;
  requestSubmit: () => Promise<DialogFormResult>;
  handlers: Map<string, { onChange: (value: unknown) => void; onBlur: () => void }>;
};

/**
 * A form on a schema: `const [form, field] = useFormValidation(schema, { onSubmit })`, then
 * `<form {...form.props}>` and `<TextField bind={field.name} />`.
 *
 * The schema is Standard Schema with its JSON Schema extension (Zod 4.2 and later, ArkType 2.2 and later, Valibot by
 * `toStandardJsonSchema()`); the one of the first render counts. Its JSON Schema gives each field's binding its rules
 * (`required`, the limits), its `validate` the messages: shown after the user left a field they changed, or after a
 * submit, then following the value. An empty field that must not be empty says so in the provider's language
 * (`valueMissing`). The form has `noValidate`: the schema decides, and a submit focuses the first invalid field.
 */
function useFormValidation<S extends FormValidationSchema>(
  schema: S,
  options: UseFormValidationOptions<S> = {},
): [FormValidation, FormValidationFields<FormValidationSchemaInput<S>>] {
  const latest = useRef(options);
  const [keeper] = useState(() => createKeeper(schema, latest));
  const { store } = keeper;
  const provider = useContext(ProviderContext);
  const snapshot = useSyncExternalStore(store.subscribe, store.snapshot, store.snapshot);

  useLayoutEffect(() => {
    latest.current = options;
  });

  // After every commit: the messages are on the fields now.
  useEffect(() => {
    keeper.commits.splice(0).forEach((resolve) => resolve());
  });

  // The provider's language: that of the `AppRoot` around the component (the form may be in a portal), else of the
  // provider around the form in the document.
  useEffect(() => {
    const unassign = keeper.form === null || provider === null ? undefined : assignProvider(keeper.form, provider);

    keeper.link.connect(keeper.form ?? provider?.element ?? document.body);
    store.refresh();

    return () => {
      keeper.link.disconnect();
      unassign?.();
    };
  }, [keeper, store, provider]);

  const form: FormValidation = {
    props: keeper.props,
    submitting: snapshot.submitting,
    valid: snapshot.valid,
    formError: snapshot.formError,
    reset: store.reset,
    requestSubmit: keeper.requestSubmit,
    isDirty: store.isDirty,
  };

  return [form, fieldsOf(keeper, snapshot) as FormValidationFields<FormValidationSchemaInput<S>>];
}

function createKeeper<S extends FormValidationSchema>(
  schema: S,
  latest: { current: UseFormValidationOptions<S> },
): FormKeeper {
  const link = new UiConfigLink({ config: () => keeper.store.refresh(), texts: () => keeper.store.refresh() });

  const store = createFormStore({
    schema,
    initial: latest.current.initial,
    onSubmit: (values) => latest.current.onSubmit?.(values),
    valueMissing: () => createLocalizer(link.i18n)('valueMissing', null),
  });

  // Resolves once the next render is committed, at the latest with the next task (a render of the store's change is
  // done by then; React may hold it back, in a test's `act`).
  const committed = () =>
    new Promise<void>((resolve) => {
      keeper.commits.push(resolve);
      setTimeout(resolve);
    });

  const requestSubmit = async (): Promise<DialogFormResult> => {
    const outcome = await store.submit();

    await committed();

    return outcome;
  };

  const keeper: FormKeeper = {
    store,
    link,
    form: null,
    commits: [],
    requestSubmit,
    handlers: new Map(),
    props: {
      noValidate: true,
      onSubmit: (event: FormEvent<HTMLFormElement>) => {
        const form = event.currentTarget;

        event.preventDefault();

        void requestSubmit().then((outcome) => {
          if (!outcome.ok) {
            focusFirstInvalid(form);
          }
        });
      },
      ref: (form) => {
        keeper.form = form;
      },
    },
  };

  return keeper;
}

// The first field of the form that is invalid (its message shows now).
function focusFirstInvalid(form: HTMLFormElement): void {
  for (const element of form.elements) {
    if (
      element instanceof HTMLElement && 'validity' in element && 'willValidate' in element && element.willValidate
      && !(element.validity as ValidityState).valid
    ) {
      focusRevealed(element);

      return;
    }
  }
}

// The bindings, nested like the schema: new objects on every render, the same functions.
function fieldsOf(keeper: FormKeeper, snapshot: FormSnapshot): Record<string, unknown> {
  const fields: Record<string, unknown> = {};

  for (const [path, rules] of keeper.store.fields) {
    const keys = path.split('.');
    const last = keys.pop()!;
    let parent = fields;

    for (const key of keys) {
      parent = (parent[key] ??= {}) as Record<string, unknown>;
    }

    const { minLength, maxLength, min, max } = rules;

    const binding: FieldBinding<unknown> = {
      ...handlersOf(keeper, path),
      value: snapshot.values.get(path),
      name: path,
      error: snapshot.errors.get(path) ?? '',
      required: rules.required,
      ...(minLength === undefined ? {} : { minLength }),
      ...(maxLength === undefined ? {} : { maxLength }),
      ...(min === undefined ? {} : { min }),
      ...(max === undefined ? {} : { max }),
    };

    parent[last] = binding;
  }

  return fields;
}

function handlersOf(keeper: FormKeeper, path: string): { onChange: (value: unknown) => void; onBlur: () => void } {
  let handlers = keeper.handlers.get(path);

  if (handlers === undefined) {
    handlers = {
      onChange: (value) => keeper.store.setValue(path, value),
      onBlur: () => keeper.store.blur(path),
    };
    keeper.handlers.set(path, handlers);
  }

  return handlers;
}

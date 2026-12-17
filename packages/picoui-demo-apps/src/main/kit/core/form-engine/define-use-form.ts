import type * as React from 'react';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import type { z } from 'zod';

import type {
  FormFields,
  FormProps,
  I18nAdapter,
  SubmitContext,
  SubmitOutcome,
  UseFormOptions,
  UseFormReturn,
} from './api/index.js';
import { bindingsOf } from './bindings.js';
import { createFormCore, type FormCore, isChanged, isValid } from './form-core.js';
import { createTranslator } from './i18n.js';

export type { FormCoreConfig, FormCoreReturn };
export { defineUseForm };

type ErrorMessage = (error: unknown) => string | undefined;

interface FormCoreConfig {
  /** The adapter of the app's i18n: a hook, called on every render (the same object while nothing changes). */
  useI18n?: () => I18nAdapter;
  /** The namespace of the app's keys (labels, messages of the schema or the server); `null` without it: the default. */
  appNamespace?: string;
  /**
   * The form-wide message of a `submit` that throws (a text, or a key of the app's namespace); a hook, called on every
   * render. Without one, or `undefined` from it: the generic message.
   */
  useErrorMessage?: () => ErrorMessage | undefined;
}

type FormCoreReturn<S extends z.ZodObject<any>> = Omit<UseFormReturn<S>, 'DialogForm'>;

const noAdapter = (): I18nAdapter | undefined => undefined;
const noErrorMessage = (): ErrorMessage | undefined => undefined;

// The form hook over the form's state (internal: `useForm` is the package's), made once: its i18n and its message of
// a failed submit. The hook renders again on every change of a field's or the form's state and of the language, with
// new bindings of the fields (`field`).
function defineUseForm(config: FormCoreConfig = {}) {
  const t = createTranslator(config);
  // Chosen once, so every render calls the same hooks.
  const useI18n = config.useI18n ?? noAdapter;
  const useErrorMessage = config.useErrorMessage ?? noErrorMessage;

  return function useForm<S extends z.ZodObject<any>>(schema: S, options: UseFormOptions<S>): FormCoreReturn<S> {
    const coreRef = useRef<FormCore | null>(null);
    coreRef.current ??= createFormCore(schema, options.initial, t);
    const core = coreRef.current;
    const store = core.store;
    const adapter = useI18n();
    core.adapter = adapter;
    core.labels = options.labels;
    useSyncExternalStore(core.subscribeForm, core.formVersion, core.formVersion);
    // A new adapter or a change of its language: every text again (the fields too).
    const adapterRef = useRef(adapter);
    useEffect(() => {
      if (adapterRef.current !== adapter) {
        adapterRef.current = adapter;
        core.touchAll();
      }
      return adapter?.onChange?.(() => core.touchAll());
    }, [adapter, core]);
    const optionsRef = useRef(options);
    optionsRef.current = options;
    const errorMessage = useErrorMessage();
    const errorMessageRef = useRef(errorMessage);
    errorMessageRef.current = errorMessage;

    const [api] = useState(() => {
      function applyServer(fieldErrors?: Record<string, string>, formError?: string) {
        core.commit(() => {
          for (const [path, msg] of Object.entries(fieldErrors ?? {})) {
            store.serverErrors.set(path, { key: msg, custom: true });
            store.shown.add(path);
          }
          if (formError) store.serverFormError = { key: formError, custom: true };
        });
      }

      // The form's element of the field by its name (a form-associated field is one of the form's `elements`).
      function focusFirstInvalid() {
        const elements = [...(store.formEl?.elements ?? [])] as (Element & { name?: string })[];
        for (const f of store.fields) {
          if (!store.errors.has(f.path) && !store.serverErrors.has(f.path)) continue;
          (elements.find((element) => element.name === f.path) as HTMLElement | undefined)?.focus();
          return;
        }
      }

      function reset() {
        core.commit(() => {
          store.values = { ...store.initial };
          store.dirty.clear();
          store.shown.clear();
          store.quiet.clear();
          store.serverErrors.clear();
          store.serverFormError = undefined;
          store.submitAttempted = false;
          store.formEl?.reset();
        });
      }

      // Validates and submits: a submit of the `<form>` (with its event), or `requestSubmit()` (without one).
      async function runSubmit(event?: React.FormEvent<HTMLFormElement>): Promise<SubmitOutcome> {
        if (store.submitting) return { ok: false };
        core.commit(() => {
          store.submitAttempted = true;
          store.serverErrors.clear();
          store.serverFormError = undefined;
          store.quiet.clear();
          for (const f of store.fields) store.shown.add(f.path);
        });
        // A bad input (a running or failed upload, a text that is no number) is the field's own: no schema knows of it.
        const badInput = [...(store.formEl?.elements ?? [])].find(
          (element) => (element as HTMLInputElement).validity?.badInput === true,
        ) as HTMLInputElement | undefined;
        if (badInput !== undefined) {
          badInput.reportValidity();
          return { ok: false };
        }
        if (!isValid(store)) {
          focusFirstInvalid();
          return { ok: false };
        }
        const ctx: SubmitContext = {
          event,
          submitter: event ? ((event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null) ?? null : null,
          setErrors: applyServer,
          reset,
        };
        core.commit(() => {
          store.submitting = true;
        });
        try {
          const result = await optionsRef.current.submit?.(store.output as z.output<S>, ctx);
          if (result) applyServer(result.fieldErrors, result.formError);
        } catch (err) {
          const message = errorMessageRef.current?.(err);
          core.commit(() => {
            store.serverFormError = message ? { key: message, custom: true } : { key: 'submitFailed' };
          });
          console.error(err);
        } finally {
          core.commit(() => {
            store.submitting = false;
          });
        }
        if (store.serverErrors.size > 0) focusFirstInvalid();
        if (store.serverFormError) {
          return { ok: false, error: t.message(store.serverFormError, core.adapter) };
        }
        return store.serverErrors.size > 0 ? { ok: false } : { ok: true };
      }

      const form: FormProps = Object.freeze({
        noValidate: true,
        onSubmit: (event: React.FormEvent<HTMLFormElement>) => {
          event.preventDefault();
          void runSubmit(event);
        },
        ref: (el: HTMLFormElement | null) => {
          store.formEl = el;
        },
      });

      return {
        form,
        reset,
        requestSubmit: () => runSubmit(),
        // Reads the values of the moment (typing does not render the hook again).
        isDirty: () => isChanged(store),
      };
    });

    const formErr = store.serverFormError ?? (store.submitAttempted ? store.rootError : undefined);

    return {
      form: api.form,
      field: bindingsOf(core) as FormFields<S['shape']>,
      submitting: store.submitting,
      valid: isValid(store),
      formError: formErr ? t.message(formErr, adapter) : undefined,
      reset: api.reset,
      requestSubmit: api.requestSubmit,
      isDirty: api.isDirty,
    };
  };
}

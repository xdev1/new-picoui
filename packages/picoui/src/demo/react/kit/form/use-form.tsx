import type { ReactNode } from 'react';
import { useMemo } from 'react';
import type { z } from 'zod';

import { DialogForm } from '../../../../main/react/index.js';
import type { UseFormOptions, UseFormReturn } from '../core/form-engine/api/form.js';
import { defineUseForm } from '../core/form-engine/define-use-form.js';
import { useI18nAdapter } from '../core/micro-app/i18n-adapter.js';
import { useFormErrorMessage } from '../core/micro-app/provider.js';

export { useForm };

const useCoreForm = /* @__PURE__ */ defineUseForm({ useI18n: useI18nAdapter, useErrorMessage: useFormErrorMessage });

/**
 * The form of a micro-app, inside its `AppRoot`: its texts from the app's i18next (the labels by the fields'
 * paths, under `labels`), a failed `submit`'s message from the provider (`formErrorMessage`), and `DialogForm`, the
 * content of a form dialog. `field` has the bindings of the package's fields
 * (`<TextField bind={field.name} />`).
 * biome-ignore lint/suspicious/noExplicitAny: Zod's own constraint for an object schema.
 */
function useForm<S extends z.ZodObject<any>>(schema: S, options: UseFormOptions<S>): UseFormReturn<S> {
  const form = useCoreForm(schema, options);
  const { requestSubmit, isDirty } = form;

  // A stable component (`requestSubmit` and `isDirty` are stable): a new one per render would remount the inputs and
  // lose the focus.
  const FormContent = useMemo(
    () => ({ children }: { children?: ReactNode }) => (
      <DialogForm confirm={requestSubmit} dirty={isDirty}>
        {children}
      </DialogForm>
    ),
    [requestSubmit, isDirty],
  );

  return { ...form, DialogForm: FormContent };
}

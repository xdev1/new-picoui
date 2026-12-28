import type { FormEvent, ReactElement, ReactNode } from 'react';
import { useState } from 'react';

import { DialogForm as UiDialogForm } from 'picoui/react';

import type { FieldMap, ValuesOf } from '../../api/index.js';
import type { FormModel, FormOptions } from '../../form/form.js';
import { createForm, nested } from '../../form/form.js';
import type { FieldsOf, FormBindings, FormProps, FormSource, UseFormOptions, UseFormResult } from '../api/index.js';
import { useWatch } from '../data/queries.js';
import { useKit } from '../shared/context.js';
import { useKitTexts } from '../texts/use-kit-texts.js';

export { modelOf, useForm, useFormModel };

// By the form's props, the same object for the form's life.
const models = new WeakMap<FormProps, FormModel>();

/** The form of a `<form>`'s props: what `FormFields` shows. */
const modelOf = (form: FormProps): FormModel | undefined => models.get(form);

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
  const { files } = useKit();
  const { submit } = options as FormOptions;
  const [model] = useState(() => createForm(source, { ...(options as FormOptions), files: () => files }, texts));

  model.update(texts, submit);

  return useFormModel(model) as unknown as UseFormResult<FieldsOf<S>>;
}

/** A form that is there already (a dialog's), as `useForm` gives it. */
function useFormModel(model: FormModel): UseFormResult<FieldMap> {
  const { requestSubmit } = model;
  const [parts] = useState(() => partsOf(model));
  const { bindings, submitting, valid, formError } = useWatch(model);

  return {
    ...parts,
    field: nested(bindings) as FormBindings<FieldMap>,
    submitting,
    valid,
    formError,
    reset: model.reset,
    requestSubmit,
    isDirty: model.changed,
    values: () => (model.valid() ? (model.values() as ValuesOf<FieldMap>) : undefined),
  };
}

// The `<form>`'s props and the dialog's form: the same on every render.
function partsOf(model: FormModel): Pick<UseFormResult<FieldMap>, 'DialogForm' | 'form'> {
  const { attach, changed, requestSubmit } = model;

  const form: FormProps = Object.freeze({
    noValidate: true,
    onSubmit: (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      void requestSubmit();
    },
    ref: attach,
  });

  // The dialog's own `<form>` is around it.
  function DialogForm({ children }: { children?: ReactNode }): ReactElement {
    return (
      <UiDialogForm confirm={requestSubmit} dirty={changed}>
        <span hidden ref={attach} />
        {children}
      </UiDialogForm>
    );
  }

  models.set(form, model);

  return { form, DialogForm };
}

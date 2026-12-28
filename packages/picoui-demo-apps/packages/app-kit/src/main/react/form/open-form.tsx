import type { ComponentType, ReactNode } from 'react';
import { useCallback, useMemo } from 'react';

import { useDialogs } from 'picoui/react';

import type { ValuesOf } from '../../api/index.js';
import type { FormModel } from '../../form/form.js';
import type { FormContent, FormDialogOptions, OpenForm as OpenAnyForm } from '../../form/open-form.js';
import { createOpenForm } from '../../form/open-form.js';
import type { FieldsOf, FormContentProps, FormSource, OpenFormOptions } from '../api/index.js';
import { useKit } from '../shared/context.js';
import { useKitTexts } from '../texts/use-kit-texts.js';
import { FormFields } from './form-fields.js';
import { useFormModel } from './use-form.js';

export { showForm, useFormDialog, useOpenForm };

type OpenForm = <const S extends FormSource>(
  source: S,
  options: OpenFormOptions<FieldsOf<S>>,
) => Promise<ValuesOf<FieldsOf<S>> | undefined>;

/**
 * `openForm(source, options)`: a form of fields or of an entity in a dialog, its fields by their types. Resolves with
 * the values once `submit` is done (the dialog stays open, with the backend's messages, while it fails), `undefined`
 * when canceled.
 */
function useOpenForm(): OpenForm {
  const open = useFormDialog();

  // The dialog's form is untyped (any source); its values are this source's.
  return useCallback<OpenForm>(
    async (source, options) =>
      (await open(source, options as FormDialogOptions<ReactNode>)) as ValuesOf<FieldsOf<typeof source>> | undefined,
    [open],
  );
}

/** `openForm`, untyped: what the flows open. */
function useFormDialog(): OpenAnyForm<ReactNode> {
  const dialogs = useDialogs();
  const texts = useKitTexts();
  const { files } = useKit();

  return useMemo(
    () => createOpenForm<ReactNode>({ texts, dialogs, files, showForm }),
    [dialogs, files, texts],
  );
}

/** A form as content: of a dialog, or in place of a record's fields. */
const showForm = (form: FormModel, content: FormContent<ReactNode>): ReactNode => (
  <FormView model={form} content={content} />
);

type FormViewProps = { model: FormModel; content: FormContent<ReactNode> };

// The form's fields, or the app's own content.
function FormView({ model, content: { layout, component, fixed } }: FormViewProps) {
  const form = useFormModel(model);
  const Content = component as ComponentType<FormContentProps<never>> | undefined;

  return (
    <>
      <span hidden ref={model.attach} />
      {Content === undefined
        ? <FormFields form={form} layout={layout} />
        : <Content form={form as unknown as FormContentProps<never>['form']} fixed={fixed} />}
    </>
  );
}

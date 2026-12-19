import type { ReactElement } from 'react';
import { useCallback } from 'react';

import { useDialogs } from 'picoui/react';

import type { FieldsOf, FormSource, OpenFormOptions, ValuesOf } from '../api/index.js';
import { useKitTexts } from '../texts/texts.js';
import { FormFields } from './form-fields.js';
import { isEntity, useForm } from './use-form.js';

export { useOpenForm };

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
  const dialogs = useDialogs();
  const texts = useKitTexts();

  return useCallback<OpenForm>(
    async (source, options) => {
      let done: unknown;

      // The content's form is untyped (any source); its values are this source's.
      const submit = async (values: object) => {
        const all = { ...values, ...options.fixed } as ValuesOf<FieldsOf<typeof source>>;

        await options.submit?.(all);
        done = all;
      };

      const result = await dialogs.form({
        title: options.title,
        // Room for a row of two fields.
        width: 'medium',
        content: <FormDialogContent source={source} options={{ ...options, submit }} />,
        buttons: { confirm: options.confirm ?? texts.kit('save') },
        nativeValidation: false,
        ...(options.createAnother === undefined ? {} : { createAnother: options.createAnother }),
      });

      return result.canceled ? undefined : (done as ValuesOf<FieldsOf<typeof source>>);
    },
    [dialogs, texts],
  );
}

type FormDialogContentProps = {
  source: FormSource;
  options: OpenFormOptions<FieldsOf<FormSource>>;
};

// The dialog's content: the form's fields in picoui's `DialogForm`, bound to the form; the fixed ones left out.
function FormDialogContent({ source, options }: FormDialogContentProps): ReactElement {
  const fields = isEntity(source) ? source.fields : source;
  const fixed = Object.keys(options.fixed ?? {});
  const layout = (options.layout ?? Object.keys(fields).filter((key) => fields[key]?.computed === false))
    .map((item) => (typeof item === 'string' ? item : item.filter((name) => !fixed.includes(name))))
    .filter((item) => (typeof item === 'string' ? !fixed.includes(item) : item.length > 0));
  const only = layout.flat();

  const form = useForm(source, {
    only,
    ...(options.initial === undefined ? {} : { initial: options.initial }),
    ...(options.labels === undefined ? {} : { labels: options.labels }),
    ...(options.submit === undefined ? {} : { submit: options.submit }),
  });

  return (
    <form.DialogForm>
      <FormFields form={form} layout={layout} />
    </form.DialogForm>
  );
}

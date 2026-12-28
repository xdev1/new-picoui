import type { ComponentType, ReactElement } from 'react';
import { useCallback } from 'react';

import { useDialogs } from 'picoui/react';

import type { ValuesOf } from '../../api/index.js';
import { isEntity, isList } from '../../shared/utils.js';
import type { FieldsOf, FormContentProps, FormLayoutSpec, FormSource, OpenFormOptions } from '../api/index.js';
import { pathOfView } from '../shared/views.js';
import { useKitTexts } from '../texts/use-kit-texts.js';
import { FormFields } from './form-fields.js';
import { useForm } from './use-form.js';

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
        width: options.width ?? 'medium',
        ...(options.subtitle === undefined ? {} : { subtitle: options.subtitle }),
        ...(options.maximizable === undefined ? {} : { maximizable: options.maximizable }),
        content: (
          <FormDialogContent
            source={source}
            options={{ ...options, submit } as OpenFormOptions<FieldsOf<FormSource>>}
          />
        ),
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

// The dialog's content: the form's fields, or the app's own content, in picoui's `DialogForm`, bound to the form; the
// fixed ones left out.
function FormDialogContent({ source, options }: FormDialogContentProps): ReactElement {
  const fields = isEntity(source) ? source.fields : source;
  const fixed = Object.keys(options.fixed ?? {});
  const isShown = (item: FormLayoutSpec[number]) => isList(item) || !fixed.includes(pathOfView(item));
  const Content = options.content as ComponentType<FormContentProps<never>> | undefined;
  const layout = (options.layout ?? Object.keys(fields).filter((key) => {
    const field = fields[key];

    return field?.computed === false && !field.readOnly;
  }))
    .map((item) => (isList(item) ? item.filter(isShown) : item))
    .filter((item) => (isList(item) ? item.length > 0 : isShown(item)));
  const only = layout.flat().map(pathOfView);

  const form = useForm(source, {
    only,
    ...(options.initial === undefined ? {} : { initial: options.initial }),
    ...(options.labels === undefined ? {} : { labels: options.labels }),
    ...(options.submit === undefined ? {} : { submit: options.submit }),
  });

  return (
    <form.DialogForm>
      {Content === undefined
        ? <FormFields form={form} layout={layout} />
        : <Content form={form as unknown as FormContentProps<never>['form']} fixed={options.fixed ?? {}} />}
    </form.DialogForm>
  );
}

import type { QueryClient } from '@tanstack/react-query';
import { QueryClientProvider, useQueryClient } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { useState } from 'react';

import type { FieldBinding, FormValidation, FormValidationSchema } from 'picoui/react';
import { Alert, DialogForm, useDialogs, useFormValidation, useToasts } from 'picoui/react';

import type { AnyResource, ResourceRecord } from '../api.js';
import { dataChanged } from '../core/data.js';
import { ValidationError } from '../core/validation-error.js';
import { changesOf, initialOf } from '../core/values.js';
import { useTexts } from '../texts/use-texts.js';
import { FieldsContext } from './context.js';
import { FormContent } from './field.js';

export { RecordForm, useDiscardQuestion, useResourceForm };

type Values = Readonly<Record<string, unknown>>;

type RecordFormProps = {
  resource: AnyResource;
  /** The record to edit; without it a new one is created. */
  record?: ResourceRecord | undefined;
  /** The values a new record gets and is not asked for. */
  fixed?: Values | undefined;
  onSaved?: (record: ResourceRecord) => void;
  /** Where the fields' labels are; `above` by default. */
  labels?: 'above' | 'aside';
  /** Around the fields: the page's `<form>`, or the dialog's `DialogForm`. */
  children: (form: FormValidation, fields: ReactNode) => ReactNode;
};

const noValues: Values = {};

/** The fields of a record as a form, which saves by the resource's `create` or `update`. */
function RecordForm(
  { resource, record, fixed = noValues, onSaved, labels = 'above', children }: RecordFormProps,
): ReactNode {
  const client = useQueryClient();
  const toasts = useToasts();
  const { text } = useTexts();
  const keys = resource.fields.map(({ key }) => key);

  // The record as it was when the editing began: its values and its version.
  const [base] = useState(record);

  const save = async (values: Values): Promise<ResourceRecord | undefined> => {
    if (base === undefined) {
      return resource.data.create?.({ ...values, ...fixed });
    }

    const changes = changesOf(base as unknown as Values, values, keys);

    return Object.keys(changes).length === 0
      ? base
      : resource.data.update?.(base.id, changes, { version: base.version });
  };

  // Untyped: the schema and the values are the resource's.
  const [form, field] = useFormValidation(resource.schema as unknown as FormValidationSchema, {
    initial: initialOf((base ?? fixed) as unknown as Values, keys) as never,
    onSubmit: async (values) => {
      try {
        const saved = await save(values as Values);

        if (saved !== undefined) {
          toasts.success(text(base === undefined ? 'created' : 'saved', { title: resource.title(saved) }));
          dataChanged(client);
          onSaved?.(saved);
        }

        return;
      } catch (error) {
        if (error instanceof ValidationError) {
          return { fieldErrors: error.fieldErrors, ...(error.message === '' ? {} : { formError: error.message }) };
        }

        console.error(error);

        return { formError: text('failed', null) };
      }
    },
  });

  const bindings = field as unknown as Readonly<Record<string, FieldBinding<unknown>>>;

  return children(
    form,
    <FieldsContext value={{ resource, open: undefined, mode: 'edit', bindings, fixed }}>
      <FormContent resource={resource} labels={labels} />
    </FieldsContext>,
  );
}

/** The page's or dialog's form of a resource, opened from anywhere below the `AppRoot`. */
function useResourceForm(): (resource: AnyResource, options?: DialogOptions) => void {
  const dialogs = useDialogs();
  const client = useQueryClient();
  const { text } = useTexts();

  return (resource, options = {}) => {
    const { record } = options;

    void dialogs.form({
      title: record === undefined
        ? resource.singular === undefined
          ? text('newTitle', { label: resource.label })
          : text('newOne', { singular: resource.singular })
        : text('editTitle', { title: resource.title(record) }),
      buttons: { confirm: text('save', null), cancel: text('cancel', null) },
      content: <DialogBody client={client} resource={resource} {...options} />,
    });
  };
}

type DialogOptions = { record?: ResourceRecord; fixed?: Values };

function DialogBody({ client, ...props }: DialogOptions & { client: QueryClient; resource: AnyResource }): ReactNode {
  return (
    <QueryClientProvider client={client}>
      <RecordForm {...props} labels="aside">
        {(form, fields) => (
          <DialogForm confirm={form.requestSubmit} dirty={form.isDirty}>
            {form.formError !== '' && <Alert tone="danger">{form.formError}</Alert>}
            {fields}
          </DialogForm>
        )}
      </RecordForm>
    </QueryClientProvider>
  );
}

/** Asks whether the changes of a form may go. */
function useDiscardQuestion(): () => Promise<boolean> {
  const dialogs = useDialogs();
  const { text } = useTexts();

  return async () => {
    const answer = await dialogs.confirm({
      title: text('discardQuestion', null),
      buttons: { confirm: text('discard', null), cancel: text('keepEditing', null) },
    });

    return !answer.canceled;
  };
}

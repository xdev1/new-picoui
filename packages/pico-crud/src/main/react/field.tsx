import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { useMemo } from 'react';

import type { FieldBinding, FieldOption } from 'picoui/react';
import {
  AutocompleteField,
  Checkbox,
  CheckboxGroup,
  DateField,
  DescriptionListItem,
  EmailField,
  FormLayout,
  NumberField,
  SelectField,
  TextareaField,
  TextField,
} from 'picoui/react';

import type { AnyResource, FieldSpec, FormFields, RecordId, ResourceRecord } from '../api.js';
import { referenceQuery } from '../core/data.js';
import { useTexts } from '../texts/use-texts.js';
import { useFields } from './context.js';
import { showValue } from './values.js';

export { FormContent };

const optionsOf = (field: FieldSpec<ResourceRecord>): readonly FieldOption[] =>
  field.values.map((value) => ({ value, label: field.options?.[value] ?? value }));

const optionOf = (resource: AnyResource, record: ResourceRecord): FieldOption => ({
  value: String(record.id),
  label: resource.title(record),
});

type ReferenceInputProps = { field: FieldSpec<ResourceRecord>; bind: FieldBinding<unknown>; disabled: boolean };

function ReferenceInput({ field, bind, disabled }: ReferenceInputProps): ReactNode {
  const target = field.reference as AnyResource;
  const value = bind.value === null || bind.value === undefined || bind.value === '' ? '' : String(bind.value);
  const isNumber = field.kind === 'number';

  // The target's records that fit the typed text.
  const load = useMemo(() => async (query: string, signal: AbortSignal) => {
    const page = await target.data.list({ page: 1, pageSize: 20, search: query, filters: {} }, signal);

    return page.rows.map((record) => optionOf(target, record));
  }, [target]);

  return (
    <ChosenReference
      target={target}
      id={value === '' ? undefined : isNumber ? Number(value) : value}
    >
      {(selected) => (
        <AutocompleteField
          label={field.label}
          name={field.key}
          load={load}
          minQueryLength={0}
          selectedOptions={selected}
          value={value}
          disabled={disabled}
          required={field.required}
          error={bind.error ?? ''}
          onChange={(next) => {
            const chosen = (Array.isArray(next) ? next[0] ?? '' : next) as string;

            bind.onChange(isNumber ? (chosen === '' ? null : Number(chosen)) : chosen);
          }}
          onBlur={bind.onBlur}
        />
      )}
    </ChosenReference>
  );
}

type ChosenReferenceProps = {
  target: AnyResource;
  id: RecordId | undefined;
  children: (selected: readonly FieldOption[]) => ReactNode;
};

// The chosen record's option, once it is loaded.
function ChosenReference({ target, id, children }: ChosenReferenceProps): ReactNode {
  const client = useQueryClient();
  const { data } = useQuery({ ...referenceQuery(client, target, id ?? ''), enabled: id !== undefined });
  const selected = useMemo(() => (data === undefined || data === null ? [] : [optionOf(target, data)]), [data, target]);

  return children(selected);
}

function Input({ field }: { field: FieldSpec<ResourceRecord> }): ReactNode {
  const state = useFields();

  if (state.mode !== 'edit') {
    return null;
  }

  const bind = state.bindings[field.key] as FieldBinding<unknown>;
  const disabled = field.key in state.fixed;

  if (field.input !== undefined) {
    return field.input(bind, field.label);
  }

  if (field.reference !== undefined) {
    return <ReferenceInput field={field} bind={bind} disabled={disabled} />;
  }

  const common = { label: field.label, disabled };
  const text = bind as FieldBinding<string>;

  switch (field.kind) {
    case 'number':
      return <NumberField {...common} bind={bind as FieldBinding<number | null>} />;
    case 'boolean':
      return <Checkbox {...common} bind={bind as FieldBinding<boolean>} />;
    case 'date':
    case 'dateTime':
      return <DateField {...common} selectionMode={field.kind} bind={text} />;
    case 'enum':
      return <SelectField {...common} options={optionsOf(field)} bind={text} />;
    case 'enums':
      return <CheckboxGroup {...common} options={optionsOf(field)} bind={bind as FieldBinding<readonly string[]>} />;
    case 'email':
      return <EmailField {...common} bind={text} />;
    default:
      return field.multiline === true
        ? <TextareaField {...common} bind={text} />
        : <TextField {...common} bind={text} />;
  }
}

function Field({ name }: { name: string }): ReactNode {
  const state = useFields();
  const texts = useTexts();
  const field = state.resource.fields.find(({ key }) => key === name) as FieldSpec<ResourceRecord>;

  return state.mode === 'view'
    ? (
      <DescriptionListItem label={field.label}>
        {showValue(field, state.record, texts, state.open)}
      </DescriptionListItem>
    )
    : <Input field={field} />;
}

// A component per field, the same ones for a resource's life, so a field keeps its state.
const components = new WeakMap<AnyResource, FormFields>();

function fieldsOf(resource: AnyResource): FormFields {
  let fields = components.get(resource);

  if (fields === undefined) {
    fields = Object.fromEntries(resource.fields.map(({ key }) => [key, () => <Field name={key} />]));
    components.set(resource, fields);
  }

  return fields;
}

type FormContentProps = { resource: AnyResource; labels?: 'above' | 'aside' };

/** The fields of a record's page or form, as the resource's `form` places them. */
function FormContent({ resource, labels = 'above' }: FormContentProps): ReactNode {
  const fields = fieldsOf(resource);

  return (
    <FormLayout labels={labels}>
      {resource.form === undefined
        ? resource.fields.map(({ key }) => <Field key={key} name={key} />)
        : resource.form(fields)}
    </FormLayout>
  );
}

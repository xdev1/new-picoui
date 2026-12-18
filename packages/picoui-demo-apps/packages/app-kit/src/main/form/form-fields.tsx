import type { ReactElement, ReactNode } from 'react';

import type { FieldBinding, FieldOption } from 'picoui/react';
import {
  AutocompleteField,
  Checkbox,
  DateField,
  EmailField,
  FormSection,
  NumberField,
  PasswordField,
  SelectField,
  TextareaField,
  TextField,
} from 'picoui/react';

import type { AnyEntity, AnyFieldSpec, FormProps, RecordRef, WhereOf } from '../api/index.js';
import { useKit } from '../shared/context.js';
import type { KitTexts } from '../texts/texts.js';
import { useKitTexts } from '../texts/texts.js';
import type { FormInternals } from './use-form.js';
import { formInternals } from './use-form.js';

export type { FormFieldsProps };
export { choiceLabel, FormFields };

type FormFieldsProps = {
  /** What `useForm` gave. */
  form: { readonly form: FormProps };
  /** The fields in their order (names); an array of several is one row. Without it: every field of the form. */
  layout?: readonly (string | readonly string[])[];
};

/**
 * A form's fields as picoui's, each by its type: a text field, a number field, a date field in its mode, a select of
 * a choice's values, an autocomplete of a relation's records, a group's fields in a section of their own.
 */
function FormFields({ form, layout }: FormFieldsProps): ReactElement | null {
  const internals = formInternals.get(form.form);
  const texts = useKitTexts();

  if (internals === undefined) {
    return null;
  }

  const names = layout ?? [...new Set(internals.core.leaves.map((leaf) => leaf.group?.key ?? leaf.path))];

  return (
    <div className="app-kit__form">
      {names.map((item) =>
        typeof item === 'string'
          ? <Item key={item} name={item} internals={internals} texts={texts} />
          : (
            <div key={item.join()} className="app-kit__form-row">
              {item.map((name) => <Item key={name} name={name} internals={internals} texts={texts} />)}
            </div>
          )
      )}
    </div>
  );
}

type ItemProps = { name: string; internals: FormInternals; texts: KitTexts };

// A field, or a group's fields under its heading.
function Item({ name, internals, texts }: ItemProps) {
  const leaves = internals.core.leaves.filter((leaf) => leaf.path === name || leaf.group?.key === name);
  const group = leaves[0]?.group;

  if (group !== undefined && group.key === name) {
    const heading = internals.labels === undefined ? texts.label(name) : texts.label(internals.labels, name);

    return (
      <FormSection heading={heading}>
        {leaves.map((leaf) => <Field key={leaf.path} path={leaf.path} spec={leaf.spec} internals={internals} />)}
      </FormSection>
    );
  }

  return leaves.map((leaf) => <Field key={leaf.path} path={leaf.path} spec={leaf.spec} internals={internals} />);
}

type FieldProps = { path: string; spec: AnyFieldSpec; internals: FormInternals };

// A field by its type; read only: disabled.
function Field({ path, spec, internals }: FieldProps): ReactNode {
  const texts = useKitTexts();
  const bind = internals.bindings[path];

  if (bind === undefined) {
    return null;
  }

  const disabled = spec.readOnly;
  const as = <V,>() => bind as FieldBinding<V>;

  switch (spec.kind) {
    case 'longText':
      return <TextareaField bind={as<string>()} disabled={disabled} />;

    case 'email':
      return <EmailField bind={as<string>()} disabled={disabled} />;

    case 'password':
      return <PasswordField bind={as<string>()} disabled={disabled} />;

    case 'number':
      return (
        <NumberField
          bind={as<number | null>()}
          disabled={disabled}
          {...(spec.step === undefined ? {} : { step: spec.step })}
        />
      );

    case 'boolean':
      return <Checkbox bind={as<boolean>()} disabled={disabled} />;

    case 'choice': {
      const options = (spec.values ?? []).map((value) => ({
        value,
        label: choiceLabel(texts, internals.labels, path, value),
      }));

      return spec.multiple
        ? <SelectField bind={as<readonly string[]>()} multiple options={options} disabled={disabled} />
        : <SelectField bind={as<string>()} options={options} disabled={disabled} />;
    }

    case 'date':
    case 'dateTime':
    case 'time':
      return <DateField bind={as<string>()} selectionMode={spec.kind} disabled={disabled} />;

    case 'belongsTo':
      return <RelationField path={path} spec={spec} internals={internals} bind={bind} />;

    case 'files':
    case 'list':
      // picoui's file upload and list field come in a later step.
      return null;

    default:
      return <TextField bind={as<string>()} disabled={disabled} />;
  }
}

/** A choice's value as a label: the app's text of `<entity><Field><Value>`, else the value made readable. */
function choiceLabel(texts: KitTexts, labels: string | undefined, path: string, value: string): string {
  return labels === undefined ? texts.label(path, value) : texts.label(labels, path, value);
}

type RelationFieldProps = FieldProps & { bind: FieldBinding<unknown> };

// The records of the other entity as an autocomplete: those the search finds, limited by `among`.
function RelationField({ path, spec, internals, bind }: RelationFieldProps) {
  const { data } = useKit();
  const target = spec.target?.();

  if (target === undefined || data === undefined) {
    return <TextField bind={bind as FieldBinding<string>} disabled />;
  }

  const among = internals.entity?.among[path];

  const load = async (query: string, signal: AbortSignal): Promise<readonly FieldOption[]> => {
    const where = among === undefined
      ? {}
      : await among(internals.core.typed(), { get: (entity, id) => data.get(entity, id, signal) });
    const page = { offset: 0, limit: 20 };
    const found = await data.find(target, { where: where as WhereOf<AnyEntity>, search: query, page }, signal);

    return found.records.map((record) => ({ value: record.id, label: titleOf(target, record) }));
  };

  const selected = (internals.refs[path] ?? []).map((ref: RecordRef) => ({ value: ref.id, label: ref.title }));

  return spec.multiple
    ? (
      <AutocompleteField
        bind={bind as FieldBinding<readonly string[]>}
        multiple
        load={load}
        minQueryLength={0}
        selectedOptions={selected}
        disabled={spec.readOnly}
      />
    )
    : (
      <AutocompleteField
        bind={bind as FieldBinding<string>}
        load={load}
        minQueryLength={0}
        selectedOptions={selected}
        disabled={spec.readOnly}
      />
    );
}

const titleOf = (entity: AnyEntity, record: Readonly<Record<string, unknown>>) =>
  String(record[entity.title] ?? record['id'] ?? '');

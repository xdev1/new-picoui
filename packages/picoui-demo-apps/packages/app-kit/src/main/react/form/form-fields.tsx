import type { ReactElement, ReactNode } from 'react';
import { useCallback, useRef } from 'react';

import type { TextFieldElement } from 'picoui';
import type { FieldBinding, FieldOption } from 'picoui/react';
import {
  AutocompleteField,
  Checkbox,
  ComboField,
  DateField,
  EmailField,
  FormSection,
  NumberField,
  PasswordField,
  SelectField,
  Stack,
  TextareaField,
  TextField,
} from 'picoui/react';

import type { AnyEntity, AnyFieldSpec, RecordRef, WhereOf } from '../../api/index.js';
import { isList, textKey } from '../../shared/utils.js';
import type { KitTexts } from '../../texts/texts.js';
import type { FormItemSpec, FormLayoutSpec, FormProps } from '../api/index.js';
import { useKit } from '../shared/context.js';
import { pathOfView } from '../shared/views.js';
import { useKitTexts } from '../texts/use-kit-texts.js';
import type { FormInternals } from './use-form.js';
import { formInternals, nested } from './use-form.js';

export type { FormFieldsProps };
export { choiceLabel, choiceOptions, FormFields, LONG_CHOICE };

type FormFieldsProps = {
  /** What `useForm` gave. */
  form: { readonly form: FormProps };
  /**
   * The fields in their order: their names, or a name with the app's own field (`render`, with its binding); an array
   * of several is one row. Without it: every field of the form.
   */
  layout?: FormLayoutSpec;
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
    <Stack>
      {names.map((item) =>
        isList(item)
          ? (
            <div key={item.map(pathOfView).join()} className="app-kit__form-row">
              {item.map((each) => <Item key={pathOfView(each)} item={each} internals={internals} texts={texts} />)}
            </div>
          )
          : <Item key={pathOfView(item)} item={item} internals={internals} texts={texts} />
      )}
    </Stack>
  );
}

type ItemProps = { item: FormItemSpec; internals: FormInternals; texts: KitTexts };

// A field, the app's own in its place, or a group's fields under its heading.
function Item({ item, internals, texts }: ItemProps) {
  const name = pathOfView(item);

  if (typeof item !== 'string') {
    const bind = nested(internals.bindings)[name];

    return bind === undefined ? null : <>{item.render(bind)}</>;
  }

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
  const help = texts.app(textKey(internals.labels ?? '', path, 'help'));
  const description = help === null ? {} : { description: help };
  const as = <V,>() => bind as FieldBinding<V>;

  switch (spec.kind) {
    case 'longText':
      return (
        <TextareaField
          bind={as<string>()}
          disabled={disabled}
          {...description}
          {...(spec.rows === undefined ? {} : { rows: spec.rows })}
        />
      );

    case 'email':
      return <EmailField bind={as<string>()} disabled={disabled} {...description} />;

    case 'password':
      return <PasswordField bind={as<string>()} disabled={disabled} />;

    case 'number':
      return (
        <NumberField
          bind={as<number | null>()}
          disabled={disabled}
          {...description}
          {...(spec.step === undefined ? {} : { step: spec.step })}
        />
      );

    case 'boolean':
      return <Checkbox bind={as<boolean>()} disabled={disabled} />;

    case 'choice': {
      const options = choiceOptions(texts, internals.labels, path, spec);

      if (!spec.multiple && options.length > LONG_CHOICE) {
        return <ComboField bind={as<string>()} options={options} disabled={disabled} {...description} />;
      }

      return spec.multiple
        ? <SelectField bind={as<readonly string[]>()} multiple options={options} disabled={disabled} {...description} />
        : <SelectField bind={as<string>()} options={options} disabled={disabled} {...description} />;
    }

    case 'date':
    case 'dateTime':
    case 'time':
      return <DateField bind={as<string>()} selectionMode={spec.kind} disabled={disabled} {...description} />;

    case 'belongsTo':
      return <RelationField path={path} spec={spec} internals={internals} bind={bind} />;

    case 'files':
    case 'list':
      // picoui's file upload and list field come in a later step.
      return null;

    default:
      return internals.entity?.file === true && path === internals.entity.title
        ? <FileNameField bind={as<string>()} />
        : <TextField bind={as<string>()} disabled={disabled} {...description} />;
  }
}

// A file's name: the first focus selects it without its extension, so typing keeps the type.
function FileNameField({ bind }: { bind: FieldBinding<string> }) {
  const selected = useRef(false);

  const ref = useCallback((input: TextFieldElement | null) => {
    const select = () => {
      if (input !== null && !selected.current) {
        const dot = input.value.lastIndexOf('.');

        selected.current = true;
        input.setSelectionRange(0, dot > 0 ? dot : input.value.length);
      }
    };

    input?.addEventListener('focus', select);

    return () => input?.removeEventListener('focus', select);
  }, []);

  return <TextField ref={ref} bind={bind} />;
}

// More values than a user looks through: they are found by typing.
const LONG_CHOICE = 15;

/** A choice's values as options, in their order; those with labels of their own (a country) by their labels. */
function choiceOptions(
  texts: KitTexts,
  labels: string | undefined,
  path: string,
  spec: AnyFieldSpec,
): readonly FieldOption[] {
  const options = (spec.values ?? []).map((value) => ({
    value,
    label: choiceLabel(texts, labels, path, value, spec),
  }));

  return spec.label === undefined
    ? options
    : options.toSorted((a, b) => a.label.localeCompare(b.label, texts.locale));
}

/**
 * A choice's value as a label: the field's own (`label`), else the app's text of `<entity><Field><Value>`, else the
 * value made readable.
 */
function choiceLabel(
  texts: KitTexts,
  labels: string | undefined,
  path: string,
  value: string,
  spec: AnyFieldSpec,
): string {
  if (spec.label !== undefined) {
    return spec.label(value, texts.locale);
  }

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
      : await among({ ...internals.initial, ...internals.core.typed() }, {
        get: (entity, id) => data.get(entity, id, signal),
      });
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

import type { AnyEntity, FieldMap } from 'domain-spec';
import type { ComponentType, ReactElement, ReactNode } from 'react';
import { useEffect, useLayoutEffect, useRef } from 'react';

import type { FormSectionElement } from 'picoui';
import { FormSection } from 'picoui/react';

import type { FormModel } from '../../form/form.js';
import type { FormField } from '../../form/form-fields.js';
import { formFieldsOf } from '../../form/form-fields.js';
import { isInput } from '../../record/entity-form.js';
import type { AnyRecord } from '../../shared/view-kit.js';
import { shownFields } from '../../shared/view-kit.js';
import type { EntityFieldProps } from '../api/index.js';
import { useWatch } from '../data/queries.js';
import { fieldView } from '../form/form-fields.js';
import { useFormContext } from './form-context.js';

export { fieldsOf };

type FieldProps = EntityFieldProps<never>;

type AnyFields = { readonly [name: string]: ComponentType<FieldProps> | AnyFields };

// The same components for an entity's every form and render: another one would start anew, without its focus.
const known = new WeakMap<AnyEntity, AnyFields>();

/** The components of an entity's fields, by their names. */
function fieldsOf(entity: AnyEntity): AnyFields {
  const fields = known.get(entity) ?? componentsOf(entity.fields);

  known.set(entity, fields);

  return fields;
}

const componentsOf = (fields: FieldMap, prefix = ''): AnyFields =>
  Object.fromEntries(
    Object.entries(fields).map(([name, { kind, fields: inner }]) => {
      const path = `${prefix}${name}`;

      return [
        name,
        kind === 'group' && inner !== undefined
          ? componentsOf(inner, `${path}.`)
          : (props: FieldProps) => <EntityField path={path} {...props} />,
      ];
    }),
  );

type EntityFieldViewProps = FieldProps & { path: string };

// A field while the record shows: its value. While it is edited: its input, or still its value where it does not change.
function EntityField({ path, label, render }: EntityFieldViewProps): ReactElement | null {
  const { entity, state } = useFormContext(`The field "${path}"`);

  if (state.mode !== 'view' && isInput(entity, state.mode, path)) {
    return <InputField form={state.form} path={path} label={label} render={render} />;
  }

  // A new record has no value of a field that is not asked for.
  return state.record === undefined ? null : <ValueField record={state.record} path={path} label={label} />;
}

type ValueFieldProps = { record: AnyRecord; path: string; label: string };

function ValueField({ record, path, label }: ValueFieldProps): ReactElement | null {
  const { kit, entity } = useFormContext(`The field "${path}"`);
  const [shown] = shownFields(kit, entity, [path], record);

  return shown === undefined ? null : (
    <div className="app-kit__record-value">
      <span className="app-kit__record-value-label">{label}</span>
      <div className="app-kit__record-value-body">{shown.value}</div>
    </div>
  );
}

type InputFieldProps = { form: FormModel; path: string; label: string; render: FieldProps['render'] };

function InputField({ form, path, label, render }: InputFieldProps): ReactElement {
  const { kit, model, formId } = useFormContext(`The field "${path}"`);
  const element = useRef<FormSectionElement>(null);

  const { bindings } = useWatch(form);

  useEffect(() => model.place(path), [model, path]);

  // After each render: a list has other fields with each of its items.
  useLayoutEffect(() => {
    if (element.current !== null && formId !== undefined) {
      linkFields(element.current, formId);
    }
  });

  const bind = bindings[path];

  const content = render === undefined || bind === undefined
    ? formFieldsOf<ReactNode>(form, [path], kit.texts, kit.data).map((field) => fieldView(labeled(field, label)))
    : form.core.asked(path) && render({ ...bind, label } as never);

  // A section without a heading has no box: the field is in the columns of the form layout around it.
  return <FormSection ref={element} role="presentation">{content}</FormSection>;
}

function labeled(field: FormField<ReactNode>, label: string): FormField<ReactNode> {
  switch (field.kind) {
    case 'field':
      return { ...field, bind: { ...field.bind, label } };

    case 'files':
      return { ...field, label };

    case 'list':
      return { ...field, heading: label };

    default:
      return field;
  }
}

const isField = (element: Element) =>
  (element.constructor as { readonly formAssociated?: boolean }).formAssociated === true
  || element.matches('input, select, textarea, button');

// The `<form>` is beside the content, not around it: the content may have forms of its own.
function linkFields(section: Element, formId: string): void {
  for (const element of section.querySelectorAll('*')) {
    if (isField(element) && element.getAttribute('form') !== formId) {
      element.setAttribute('form', formId);
    }
  }
}

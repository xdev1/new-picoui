import type { FieldData, Fields } from 'domain-spec/reading';
import { isMany, targetOf } from 'domain-spec/reading';
import type { ComponentType, ReactElement, ReactNode } from 'react';
import { useEffect, useLayoutEffect, useMemo, useRef, useSyncExternalStore } from 'react';

import type { FieldOption, FormSectionElement, TextFieldElement } from 'picoui';
import type { FieldBinding } from 'picoui/react';
import {
  AutocompleteField,
  Button,
  Checkbox,
  ComboField,
  DateField,
  EmailField,
  FileUpload,
  FormSection,
  NumberField,
  PasswordField,
  SelectField,
  TextareaField,
  TextField,
} from 'picoui/react';

import type { FieldsForm } from '../form/fields-form.js';
import { selectNameOnFocus } from '../form/focus.js';
import type { Place, Values } from '../form/places.js';
import { valueIn } from '../form/places.js';
import type { ChoiceLook } from '../value/value-text.js';
import { labelOf, valueContent, valueText } from '../value/value-text.js';
import { useViewData } from './data.js';
import type { AnyRecord, ShownForm } from './form-context.js';
import { useFormContext } from './form-context.js';
import { Icon } from './icon.js';
import { showValue } from './value-view.js';

export { componentsOf };

// biome-ignore lint/suspicious/noExplicitAny: a binding of any value, in both directions of its functions.
type AnyBinding = FieldBinding<any>;

/** What the components of the fields take, whatever their types. */
type FieldProps = ChoiceLook & {
  label: string;
  description?: string | undefined;
  show?: string;
  rows?: number;
  render?: (bind: never) => ReactNode;
  renderValue?: (record: never) => ReactNode;
};

type AnyFields = { readonly [name: string]: ComponentType<FieldProps> | AnyFields };

// The same components for every form and render: another one would start anew, without its focus.
const known = new WeakMap<Fields, AnyFields>();

/** The components of fields by their names: `title`, `address.city`, `status`, `status.cancelled.reason`, `file.name`. */
function componentsOf(fields: Fields): AnyFields {
  const found = known.get(fields)
    ?? Object.fromEntries(Object.entries(fields).map(([name, field]) => [name, componentOf(name, field)]));

  known.set(fields, found);

  return found;
}

function componentOf(name: string, field: FieldData): AnyFields[string] {
  const partsOf = (inner: Fields, state?: string): AnyFields =>
    Object.fromEntries(
      Object.entries(inner).map(([key, each]) => [key, viewOf({ top: name, inner: key, field: each, state })]),
    );

  switch (field.kind) {
    case 'group':
      return partsOf(field.fields ?? {});

    case 'file':
      return withParts(viewOf({ top: name, field }), partsOf(field.fields ?? {}));

    case 'oneOf':
      return withParts(
        viewOf({ top: name, inner: 'is', field }),
        Object.fromEntries(Object.entries(field.states ?? {}).map(([state, inner]) => [state, partsOf(inner, state)])),
      );

    default:
      return viewOf({ top: name, field });
  }
}

type FieldPlace = Pick<Place, 'top' | 'field'> & {
  readonly inner?: string;
  readonly state?: string | undefined;
};

const pathOf = ({ top, inner, state }: FieldPlace) =>
  [top, state, inner].filter((part) => part !== undefined).join('.');

const viewOf = (place: FieldPlace): ComponentType<FieldProps> => (props) => <FieldView place={place} {...props} />;

// Not by assigning: a function has a `name` of its own.
const withParts = (component: ComponentType<FieldProps>, parts: AnyFields): AnyFields[string] =>
  Object.defineProperties(
    component,
    Object.fromEntries(Object.entries(parts).map(([name, value]) => [name, { value }])),
  );

type ViewProps = FieldProps & { place: FieldPlace };

// A field while the record shows: its value. While it is edited: its input, or still its value where it does not change.
function FieldView({ place, ...props }: ViewProps): ReactElement | null {
  const path = pathOf(place);
  const context = useFormContext(`The field "${path}"`);
  const { form, record, need } = context;
  const { top, field } = place;
  const { show } = props;

  useLayoutEffect(() => {
    if (targetOf(field) !== undefined && show !== undefined && place.inner === undefined) {
      need(top, show);
    }
  }, [need, top, field, show, place]);

  const input = form?.core.places.find((each) => each.path === path);

  if (form !== undefined && input !== undefined) {
    return <InputField context={context} form={form} place={input} {...props} />;
  }

  // A new record has no value of a field that is not asked for.
  return record === undefined ? null : <ValueField context={context} record={record} place={place} {...props} />;
}

type ValueFieldProps = ViewProps & { context: ShownForm; record: AnyRecord };

function ValueField({ context, record, place, ...props }: ValueFieldProps): ReactElement | null {
  const { label, renderValue } = props;
  const { top, state } = place;

  if (
    record.hidden.includes(top)
    || (state !== undefined && (record[top] as { readonly is: string } | undefined)?.is !== state)
  ) {
    return null;
  }

  const own = renderValue?.(record as never);
  const shown = own ?? <PlainValue context={context} record={record} place={place} {...props} />;

  return (
    <div className="app-kit__record-value">
      <span className="app-kit__record-value-label">{label}</span>
      <div className="app-kit__record-value-body">{shown}</div>
    </div>
  );
}

function PlainValue({ context, record, place, show, labels, tones }: ValueFieldProps): ReactNode {
  const { texts } = context;
  const { top, inner, field, state } = place;
  const target = useTargetField(field, show);

  if (targetOf(field) !== undefined) {
    return relatedOf(record, top).map((each) => valueText(target, each[show ?? ''], texts)).join(', ') || '–';
  }

  // A state by its whole value.
  const value = field.kind === 'oneOf' ? record[top] : valueIn(record, { top, inner, state });

  return showValue(valueContent(field, value, texts, { labels, tones })) || '–';
}

/** The related records of a relation, as many as there are and may be seen. */
const relatedOf = (record: AnyRecord | undefined, relation: string) =>
  [record?.related[relation] ?? []].flat() as unknown as readonly (Values & { readonly id: string })[];

// The field of the other record a relation shows.
function useTargetField(field: FieldData, show = ''): FieldData {
  const target = targetOf(field);
  const { any } = useViewData();
  const fields = target === undefined ? undefined : any.domain.model.entities[target]?.fields as Fields | undefined;

  return fields?.[show] ?? textField;
}

const textField = { kind: 'text' } as FieldData;

type InputFieldProps = Omit<ViewProps, 'place'> & { context: ShownForm; form: FieldsForm; place: Place };

function InputField(props: InputFieldProps): ReactElement {
  const { context: { texts, formId }, form, place, label, description, render } = props;
  const { core } = form;
  const { path, field } = place;
  const element = useRef<FormSectionElement>(null);

  useSyncExternalStore(core.subscribe, core.version);
  useEffect(() => form.place(path), [form, path]);

  useLayoutEffect(() => {
    if (element.current !== null && formId !== undefined) {
      linkFields(element.current, formId);
    }
  });

  const message = core.message(path);
  // Money is typed without its currency, which the label names.
  const currency = field.kind === 'number' && typeof field.format === 'object' ? field.format.currency : undefined;
  const shownLabel = currency === undefined ? label : `${label} (${currency})`;

  const bind = {
    value: core.value(path),
    onChange: (value: unknown) => core.change(path, value),
    onBlur: () => core.blur(path),
    name: path,
    label: shownLabel,
    error: message?.isVisible === true ? texts.problem(message.problem) : '',
    required: field.required,
    ...limitsOf(field),
  } as AnyBinding;

  const content = !core.asked(path)
    ? null
    : render === undefined
    ? <FittingField {...props} bind={bind} description={description} />
    : render(bind as never);

  // A section without a heading has no box: the field is in the columns of the form layout around it.
  return <FormSection ref={element} role="presentation">{content}</FormSection>;
}

const limitNames = ['min', 'max', 'minLength', 'maxLength'];

// The limits a field's kind has, for its input.
const limitsOf = (field: FieldData) =>
  Object.fromEntries(Object.entries(field).filter(([name, limit]) => limitNames.includes(name) && limit !== undefined));

// So many values are a list to choose from, more are found by typing.
const LONG_CHOICE = 15;

type FittingFieldProps = InputFieldProps & { bind: AnyBinding };

function FittingField(props: FittingFieldProps): ReactElement {
  const { place: { path, top, field, inner }, bind, description, rows, labels } = props;
  const { kind } = field;
  const step = field.kind === 'number' ? field.step : undefined;
  const multiple = isMany(field);
  const common = { bind, description };

  switch (kind) {
    case 'longText':
      return <TextareaField {...common} {...(rows === undefined ? {} : { rows })} />;

    case 'email':
      return <EmailField {...common} />;

    case 'password':
      return <PasswordField {...common} />;

    case 'number':
      return <NumberField {...common} {...(step === undefined ? {} : { step })} />;

    case 'boolean':
      return <Checkbox {...common} />;

    case 'date':
    case 'dateTime':
    case 'time':
      return <DateField {...common} selectionMode={kind} />;

    case 'choice': {
      const options = (field.values ?? []).map((value) => ({ value, label: labelOf(labels, value) }));

      if (multiple) {
        return <SelectField {...common} options={options} multiple />;
      }

      return options.length > LONG_CHOICE
        ? <ComboField {...common} options={options} />
        : <SelectField {...common} options={options} />;
    }

    case 'belongsTo':
      return <RelationField {...props} />;

    case 'file':
      return <SingleFile {...props} />;

    default:
      // A file's name.
      return inner === 'name' && path === `${top}.name`
        ? <TextField ref={selectName} {...common} />
        : <TextField {...common} />;
  }
}

// Only a file's: another field named `name` is no file name.
const selectName = (input: TextFieldElement | null) =>
  input !== null && input.value.includes('.') ? selectNameOnFocus(input) : undefined;

const firstPage = { offset: 0, limit: 20 } as const;

// The records the server offers for the values the form has now.
function RelationField({ context, form, place, show = '', bind, description }: FittingFieldProps): ReactElement {
  const { texts, record, choices, dependsOnValues } = context;
  const { top, field } = place;
  const target = useTargetField(field, show);
  const latest = useRef(choices);
  // Another function: what was loaded for other values is no longer offered.
  const version = dependsOnValues(top) ? JSON.stringify({ ...form.core.values(), [top]: undefined }) : '';

  latest.current = choices;

  // biome-ignore lint/correctness/useExhaustiveDependencies: by the version, see above.
  const load = useMemo(() => async (search: string, signal: AbortSignal): Promise<readonly FieldOption[]> => {
    const { records } = await latest.current(top, { show: [show], search, page: firstPage }, signal);

    return (records as unknown as readonly Values[]).map((each) => ({
      value: String(each['id']),
      label: valueText(target, each[show], texts),
    }));
  }, [top, show, target, texts, version]);

  const selectedOptions = useMemo(
    () => relatedOf(record, top).map((each) => ({ value: each.id, label: valueText(target, each[show], texts) })),
    [record, top, show, target, texts],
  );

  return (
    <AutocompleteField
      bind={bind}
      description={description}
      minQueryLength={0}
      selectedOptions={selectedOptions}
      load={load}
      {...(isMany(field) ? { multiple: true } : {})}
    />
  );
}

// The file the record has, until another one is uploaded in its place.
function SingleFile({ context: { texts }, form, place: { path, field }, bind, description }: FittingFieldProps) {
  const { label = '', name = '', error = '' } = bind;
  const value = form.core.value(path) as { readonly name: string } | undefined;
  const kept = value !== undefined && !form.isStaged(value) ? value : undefined;

  return (
    <div className="app-kit__form-files">
      <span className="app-kit__form-files-label" aria-hidden>{label}{field.required && ' *'}</span>
      <div className="app-kit__form-files-body">
        {description !== undefined && <span className="app-kit__form-files-help">{description}</span>}
        {kept !== undefined && (
          <ul className="app-kit__form-files-kept">
            <li>
              <span>{kept.name}</span>
              {!field.required && (
                <Button
                  type="button"
                  variant="subtle"
                  aria-label={texts.kit('removeItem', { title: kept.name })}
                  onClick={() => form.core.change(path, undefined)}
                >
                  <Icon name="remove" />
                </Button>
              )}
            </li>
          </ul>
        )}
        <FileUpload
          aria-label={label}
          previews
          name={name}
          error={error}
          upload={form.upload}
          onChange={(items) => form.changeFile(path, items)}
        />
      </div>
    </div>
  );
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

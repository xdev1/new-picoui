/** @jsxRuntime classic */
/** @jsx h */
/** @jsxFrag Fragment */
import { Fragment, h } from '../../shared/vdom/vdom.js';
import { optionsOf } from '../core/filters.js';
import type { BuiltInEditorSpec } from '../editors.js';
import { builtInEditorOf } from '../editors.js';
import type { RowEdit } from '../state/row-edit.js';
import type { FormField } from '../state/table-model.js';
import type { ViewContext } from './context.js';
import { Content, flag, Icon, Tag } from './parts.js';

export { EditForm };

type Props<Row> = {
  context: ViewContext<Row>;
  edit: RowEdit<Row>;
};

// The form of the edited row (in its place) or of a new row (at the top of the rows), over the whole width: a field
// per editor, in as many columns as fit, then the message of a failed save, Cancel and OK ("Add" for a new row).
// Enter in a text input saves, Escape cancels (see the element's keys). While the draft is saved, the form is blocked
// and OK turns its icon.
function EditForm<Row>({ context, edit }: Props<Row>) {
  const { view, model } = context;
  const { text } = view;

  return (
    <div role="row" class="data-table__edit-row" data-row-key={edit.key} data-edit-form="">
      <div role="cell" class="data-table__edit-cell">
        <div
          role="group"
          class="data-table__edit-form"
          aria-label={text(edit.isNew ? 'tableNewRow' : 'tableEditRow', null)}
          inert={edit.saving}
        >
          <div class="data-table__edit-fields">
            {view.formFields.map((field) => (
              <div key={field.key} class="data-table__edit-field" data-edit-key={field.key}>
                <EditorField context={context} edit={edit} field={field} />
              </div>
            ))}
          </div>
          <div class="data-table__edit-footer">
            {edit.error !== undefined && <span role="alert" class="data-table__error">{edit.error}</span>}
            <Tag of="button" type="button" variant="subtle" data-edit-cancel="" onclick={() => model.edit.cancel()}>
              {text('tableCancelEdit', null)}
            </Tag>
            <Tag
              of="button"
              type="button"
              variant="primary"
              data-edit-save=""
              data-busy={flag(edit.saving)}
              aria-busy={String(edit.saving)}
              onclick={() => model.edit.save()}
            >
              {edit.saving && <Icon name="refresh" />}
              {text(edit.isNew ? 'tableConfirmNew' : 'tableConfirmEdit', null)}
            </Tag>
          </div>
        </div>
      </div>
    </div>
  );
}

type FieldProps<Row> = Props<Row> & { field: FormField<Row> };

// The editor of one field: a built-in one is one of this package's fields, labeled by the field's label; an app's own
// gets a label above its control, and is made once per opening of the form.
function EditorField<Row>({ context, edit, field }: FieldProps<Row>) {
  const { view, model, place } = context;
  const spec = builtInEditorOf(field.edit);
  const change = (value: unknown) => model.edit.change({ [field.key]: value } as Partial<Row>);

  if (spec !== undefined) {
    return <BuiltInEditor label={field.label} spec={spec} value={edit.draft[field.key]} change={change} />;
  }

  const labelId = `${view.id}-edit-${field.key}`;
  const editor = field.edit;

  const control = typeof editor !== 'function'
    ? null
    : model.controlOf(`edit:${field.key}`, String(edit.id), () =>
      editor({
        row: edit.row,
        draft: edit.draft,
        columnKey: field.key,
        value: edit.draft[field.key],
        change: (patch) => model.edit.change(patch),
        labelledBy: labelId,
      }));

  return (
    <>
      <span class="data-table__edit-label">{field.label}</span>
      <Content content={control} place={place} label={{ id: labelId, text: field.label }} />
    </>
  );
}

type BuiltInEditorProps = {
  label: string;
  spec: BuiltInEditorSpec;
  value: unknown;
  change: (value: unknown) => void;
};

function BuiltInEditor({ label, spec, value, change }: BuiltInEditorProps) {
  const text = value === null || value === undefined ? '' : String(value);
  const valueOf = (event: Event) => (event.currentTarget as HTMLInputElement).value;
  const options = spec.kind === 'select' ? optionsOf(spec.settings.options) : [];

  switch (spec.kind) {
    // Its text is not trimmed: that is up to `saveRow`.
    case 'text':
      return (
        <Tag
          of="textField"
          class="data-table__editor"
          label={label}
          placeholder={spec.settings.placeholder ?? ''}
          value={text}
          oninput={(event: Event) => change(valueOf(event))}
        />
      );

    case 'select':
      return (
        <Tag
          of="selectField"
          class="data-table__editor"
          label={label}
          // One of its options, always: required, so it has no clear button (its mark is hidden: every editor would
          // need one). A column that may be empty has an option for that (the value `''`).
          required
          options={options}
          values={options.some((option) => option.value === text) ? [text] : []}
          onchange={(event: Event) => change(valueOf(event))}
        />
      );

    case 'date':
      return (
        <Tag
          of="dateField"
          class="data-table__editor"
          label={label}
          placeholder={spec.settings.placeholder ?? ''}
          value={text}
          onchange={(event: Event) => change(valueOf(event))}
        />
      );
  }
}

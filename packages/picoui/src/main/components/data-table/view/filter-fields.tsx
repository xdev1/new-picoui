/** @jsxRuntime classic */
/** @jsx h */
/** @jsxFrag Fragment */
import type { FieldOption, FilterValue } from '../../../index.js';
import { h } from '../../shared/vdom/vdom.js';
import { optionsOf } from '../core/filters.js';
import type { BuiltInFilterSpec } from '../filters.js';
import {
  builtInFilterOf,
  dateRangeOf,
  numberRangeOf,
  selectedValuesOf,
  TEXT_MATCHES,
  textValueOf,
} from '../filters.js';
import type { FilterEntry } from '../state/table-model.js';
import type { ViewContext } from './context.js';
import { Content, Tag } from './parts.js';

export { FilterField, filterLabelId };

type Props<Row> = {
  context: ViewContext<Row>;
  entry: FilterEntry;
};

// What a built-in filter's control needs: its label, its value in the draft, and how it changes the draft.
type ControlProps<Row> = Props<Row> & {
  value: FilterValue | undefined;
  change: (value: FilterValue | undefined) => void;
};

// The id of a filter's label: an app's own control is named by it (`labelledBy`). The label with this id is a hidden
// one beside the control, in the light DOM (the drawer's own, in the shadow root, is out of an id's reach).
function filterLabelId(tableId: string, key: string): string {
  return `${tableId}-filter-${key}`;
}

// The control of one filter in the drawer. Every change is only a draft (`change`), which "Apply" applies, all filters
// at once: no filter waits for Enter. The drawer shows the filter's label beside it: a built-in filter is one of this
// package's fields, named by its own label, which only assistive technology reads; an app's own is named by the
// drawer's label (`labelledBy`).
function FilterField<Row>({ context, entry }: Props<Row>) {
  const { view, model, place } = context;
  const { drawer } = view;
  const spec = builtInFilterOf(entry.filter);
  const value = drawer.draft[entry.key];
  const change = (next: FilterValue | undefined) => drawer.change(entry.key, next);

  if (spec !== undefined) {
    return <BuiltInControl context={context} entry={entry} spec={spec} value={value} change={change} />;
  }

  const filter = entry.filter;

  // An app's own control: made when the drawer opens, and again when its value changes from outside (Reset, Clear, a
  // saved filter).
  const control = typeof filter !== 'function'
    ? null
    : model.controlOf(
      `filter:${entry.key}`,
      drawer.revisionOf(entry.key),
      () => filter({ value, onChange: change, labelledBy: filterLabelId(view.id, entry.key) }),
    );

  return (
    <Content
      content={control}
      place={place}
      label={{ id: filterLabelId(view.id, entry.key), text: entry.label }}
    />
  );
}

function BuiltInControl<Row>(props: ControlProps<Row> & { spec: BuiltInFilterSpec }) {
  switch (props.spec.kind) {
    case 'text':
      return (
        <TextControl
          {...props}
          matchModes={props.spec.settings.matchModes === true}
          placeholder={props.spec.settings.placeholder}
        />
      );
    case 'select':
      return (
        <SelectControl
          {...props}
          options={optionsOf(props.spec.settings.options)}
          multiple={props.spec.settings.multiple === true}
        />
      );
    case 'autocomplete':
      return <AutocompleteControl {...props} settings={props.spec.settings} />;
    case 'dateRange':
      return <DateRangeControl {...props} />;
    case 'numberRange':
      return <NumberRangeControl {...props} />;
    case 'boolean':
      return <BooleanControl {...props} />;
  }
}

type TextControlProps<Row> = ControlProps<Row> & { matchModes: boolean; placeholder: string | undefined };

// A text field, with `matchModes` a subtle select field in front of it (in its slot `start`), how the text must match: contains (the default), starts
// with, ends with. The value is `{ text, match }` with the trimmed text; an empty text removes the filter. What is
// typed stays in the field (a space at its end is not thrown away while typing): the field is only set when the value
// changes from outside.
function TextControl<Row>({ context, entry, value, change, matchModes, placeholder }: TextControlProps<Row>) {
  const { text } = context.view;
  const current = textValueOf(value);
  const match = current?.match ?? 'contains';
  const emit = (typed: string, nextMatch: string) => {
    const known = TEXT_MATCHES.find((candidate) => candidate === nextMatch) ?? 'contains';

    change(typed.trim() === '' ? undefined : { text: typed.trim(), match: known });
  };

  // The field of this filter: the select in front of it needs what is typed.
  const fieldOf = (element: EventTarget | null) =>
    (element as HTMLElement).closest<HTMLInputElement>('[data-filter-control]');

  return (
    <Tag
      of="textField"
      // A new field per change from outside: it takes the value then, and keeps what is typed otherwise.
      key={context.view.drawer.revisionOf(entry.key)}
      class="data-table__filter-control data-table__unlabeled"
      data-filter-control=""
      label={entry.label}
      placeholder={placeholder ?? text('tableFilterPlaceholder', null)}
      clearable
      defaultValue={current?.text ?? ''}
      oninput={(event: Event) => {
        const field = event.currentTarget as HTMLInputElement;

        emit(field.value, field.querySelector<HTMLInputElement>('.data-table__match-select')?.value ?? 'contains');
      }}
    >
      {matchModes && (
        <Tag
          of="selectField"
          slot="start"
          class="data-table__match-select data-table__unlabeled"
          variant="subtle"
          label={text('tableTextMatch', null)}
          // Always one of the modes: no clear button.
          required
          options={[
            { value: 'contains', label: text('tableTextContains', null) },
            { value: 'startsWith', label: text('tableTextStartsWith', null) },
            { value: 'endsWith', label: text('tableTextEndsWith', null) },
          ]}
          values={[match]}
          onchange={(event: Event) =>
            emit(fieldOf(event.currentTarget)?.value ?? '', (event.currentTarget as HTMLInputElement).value)}
          // Its changes are its own: the field's `input` is about the text.
          oninput={(event: Event) => event.stopPropagation()}
        />
      )}
    </Tag>
  );
}

type SelectControlProps<Row> = ControlProps<Row> & { options: readonly FieldOption[]; multiple: boolean };

// A select, single or multiple: the chosen labels comma separated, "All" while nothing is chosen; its clear button
// removes the filter.
function SelectControl<Row>({ context, entry, value, change, options, multiple }: SelectControlProps<Row>) {
  return (
    <Tag
      of="selectField"
      class="data-table__filter-control data-table__unlabeled"
      data-filter-control=""
      label={entry.label}
      placeholder={context.view.text('tableFilterAll', null)}
      multiple={multiple}
      maxChips={0}
      options={options}
      values={selectedValuesOf(value)}
      onchange={(event: Event) => change(chosenValueOf(event.currentTarget, multiple))}
    />
  );
}

type AutocompleteControlProps<Row> = ControlProps<Row> & {
  settings: Extract<BuiltInFilterSpec, { kind: 'autocomplete' }>['settings'];
};

// An autocomplete: its options come from `load` while typing. The labels of the chosen options are noted for the
// filter's pill (the options are gone when the drawer closes).
function AutocompleteControl<Row>({ context, entry, value, change, settings }: AutocompleteControlProps<Row>) {
  const { model, view } = context;
  const multiple = settings.multiple === true;
  const labels = model.filterLabelsOf(entry.key);

  return (
    <Tag
      of="autocompleteField"
      key={view.drawer.revisionOf(entry.key)}
      class="data-table__filter-control data-table__unlabeled"
      data-filter-control=""
      label={entry.label}
      placeholder={view.text('tableFilterAll', null)}
      multiple={multiple}
      maxChips={settings.maxChips ?? 2}
      minQueryLength={settings.minQueryLength ?? 0}
      load={settings.load}
      // The chosen values with the labels noted for them (the field has not loaded their options).
      selectedOptions={selectedValuesOf(value).map((item) => ({ value: item, label: labels.get(item) ?? item }))}
      onchange={(event: Event) => {
        const field = event.currentTarget as HTMLElement & { selectedOptions: readonly FieldOption[] };

        model.noteFilterLabels(entry.key, field.selectedOptions);
        change(chosenValueOf(field, multiple));
      }}
    />
  );
}

// What a select or an autocomplete gives the filter: the chosen value, with `multiple` the list of them, nothing
// without a choice.
function chosenValueOf(field: EventTarget | null, multiple: boolean): FilterValue | undefined {
  const { values } = field as HTMLElement & { values: readonly string[] };

  return values.length === 0 ? undefined : multiple ? [...values] : values[0];
}

// A date field for a range, its picker with two months: the value is `{ from, to }` (yyyy-mm-dd, both inclusive).
function DateRangeControl<Row>({ context, entry, value, change }: ControlProps<Row>) {
  const range = dateRangeOf(value);

  return (
    <Tag
      of="dateField"
      class="data-table__filter-control data-table__unlabeled"
      data-filter-control=""
      label={entry.label}
      placeholder={context.view.text('tableFilterAll', null)}
      selectionMode="dateRange"
      maxSheetCount={2}
      value={range === undefined ? '' : `${range.from},${range.to}`}
      onchange={(event: Event) => {
        const [from, to] = (event.currentTarget as HTMLInputElement).value.split(',');

        change(from === undefined || from === '' || to === undefined ? undefined : { from, to });
      }}
    />
  );
}

// Two number fields, from and to, both inclusive. An empty side is open; both empty remove the filter.
function NumberRangeControl<Row>({ context, entry, value, change }: ControlProps<Row>) {
  const { text } = context.view;
  const range = numberRangeOf(value);
  const numberOf = (event: Event) => (event.currentTarget as HTMLElement & { value: number | null }).value ?? undefined;

  const emit = (from: number | undefined, to: number | undefined) =>
    change(
      from === undefined && to === undefined
        ? undefined
        : { ...(from === undefined ? {} : { from }), ...(to === undefined ? {} : { to }) },
    );

  return (
    <div class="data-table__filter-range" role="group" aria-label={entry.label}>
      <Tag
        of="numberField"
        class="data-table__filter-control data-table__unlabeled"
        data-filter-control=""
        label={`${entry.label} ${text('tableRangeFrom', null)}`}
        placeholder={text('tableRangeFrom', null)}
        value={range?.from ?? null}
        oninput={(event: Event) => emit(numberOf(event), range?.to)}
      />
      <span aria-hidden="true">–</span>
      <Tag
        of="numberField"
        class="data-table__filter-control data-table__unlabeled"
        label={`${entry.label} ${text('tableRangeTo', null)}`}
        placeholder={text('tableRangeTo', null)}
        value={range?.to ?? null}
        oninput={(event: Event) => emit(range?.from, numberOf(event))}
      />
    </div>
  );
}

// All, Yes or No, as a segmented radio group. All removes the filter; Yes and No are `true` and `false`.
function BooleanControl<Row>({ context, entry, value, change }: ControlProps<Row>) {
  const { text } = context.view;

  return (
    <Tag
      of="radioGroup"
      class="data-table__filter-control data-table__unlabeled"
      data-filter-control=""
      label={entry.label}
      appearance="segmented"
      orientation="horizontal"
      options={[
        { value: 'all', label: text('tableFilterAll', null) },
        { value: 'yes', label: text('tableFilterYes', null) },
        { value: 'no', label: text('tableFilterNo', null) },
      ]}
      value={value === true ? 'yes' : value === false ? 'no' : 'all'}
      onchange={(event: Event) => {
        const chosen = (event.currentTarget as HTMLInputElement).value;

        change(chosen === 'all' ? undefined : chosen === 'yes');
      }}
    />
  );
}

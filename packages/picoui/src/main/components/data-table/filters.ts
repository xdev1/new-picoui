import type {
  AutocompleteFilterSettings,
  BuiltInFilter,
  DateRangeFilterValue,
  FilterValue,
  NumberRangeFilterValue,
  SelectFilterSettings,
  TableFilter,
  TextFilterMatch,
  TextFilterSettings,
  TextFilterValue,
} from '../../api/data-table/index.js';
import { constant } from '../shared/utils.js';
import type { FilterSummary, SummaryContext } from './core/filters.js';
import { fallbackSummary, isRecord, optionsOf } from './core/filters.js';

export type { BuiltInFilterSpec };
export {
  autocompleteFilter,
  booleanFilter,
  builtInFilterOf,
  dateRangeFilter,
  dateRangeOf,
  numberRangeFilter,
  numberRangeOf,
  selectedValuesOf,
  selectFilter,
  summaryOf,
  TEXT_MATCHES,
  textFilter,
  textValueOf,
};

// A filter of the library, as the filter drawer renders it (`view/filter-fields.tsx`) and the pills summarize it. The
// app only sees the opaque `BuiltInFilter`.
type BuiltInFilterSpec =
  | { kind: 'text'; settings: TextFilterSettings }
  | { kind: 'select'; settings: SelectFilterSettings }
  | { kind: 'autocomplete'; settings: AutocompleteFilterSettings }
  | { kind: 'dateRange' }
  | { kind: 'numberRange' }
  | { kind: 'boolean' };

const TEXT_MATCHES = constant(['contains', 'startsWith', 'endsWith'] as const satisfies readonly TextFilterMatch[]);

// A long list of values is summarized in its pill: the first one and how many more (`Open +2`).
const LONG_SUMMARY = 16;

function builtIn(spec: BuiltInFilterSpec): BuiltInFilter {
  return spec as unknown as BuiltInFilter;
}

// The library's filter behind a table's filter; `undefined` for an app's own (a function).
function builtInFilterOf(filter: TableFilter): BuiltInFilterSpec | undefined {
  return typeof filter === 'function' ? undefined : filter as unknown as BuiltInFilterSpec;
}

/**
 * A text filter: its value is `{ text, match }` (the text trimmed; an empty one removes the filter), `match` always
 * `'contains'` without `matchModes`, which adds a select of how the text must match.
 */
function textFilter(settings: TextFilterSettings = {}): BuiltInFilter {
  return builtIn({ kind: 'text', settings });
}

/** A select: the value of the chosen option, or with `multiple` a list of them. */
function selectFilter(settings: SelectFilterSettings): BuiltInFilter {
  return builtIn({ kind: 'select', settings });
}

/**
 * An autocomplete, its options loaded while typing: the value of the chosen option, or with `multiple` a list of
 * them.
 */
function autocompleteFilter(settings: AutocompleteFilterSettings): BuiltInFilter {
  return builtIn({ kind: 'autocomplete', settings });
}

/** A date range: `{ from, to }` (yyyy-mm-dd, both inclusive). */
function dateRangeFilter(): BuiltInFilter {
  return builtIn({ kind: 'dateRange' });
}

/** A number range: `{ from?, to? }`, both inclusive, at least one of them. */
function numberRangeFilter(): BuiltInFilter {
  return builtIn({ kind: 'numberRange' });
}

/** Yes or no: `true` or `false`; "All" is no filter. */
function booleanFilter(): BuiltInFilter {
  return builtIn({ kind: 'boolean' });
}

function textValueOf(value: FilterValue | undefined): TextFilterValue | undefined {
  if (!isRecord(value)) {
    return undefined;
  }

  const { text, match } = value;
  const known = TEXT_MATCHES.find((candidate) => candidate === match);

  return typeof text === 'string' && known !== undefined ? { text, match: known } : undefined;
}

function numberRangeOf(value: FilterValue | undefined): NumberRangeFilterValue | undefined {
  if (!isRecord(value)) {
    return undefined;
  }

  const from = typeof value['from'] === 'number' ? value['from'] : undefined;
  const to = typeof value['to'] === 'number' ? value['to'] : undefined;

  return from === undefined && to === undefined
    ? undefined
    : { ...(from === undefined ? {} : { from }), ...(to === undefined ? {} : { to }) };
}

function dateRangeOf(value: FilterValue | undefined): DateRangeFilterValue | undefined {
  if (!isRecord(value)) {
    return undefined;
  }

  const { from, to } = value;

  return typeof from === 'string' && typeof to === 'string' ? { from, to } : undefined;
}

// The chosen values of a select or an autocomplete: one, or a list.
function selectedValuesOf(value: FilterValue | undefined): readonly string[] {
  if (Array.isArray(value)) {
    return value.filter((item): item is string => typeof item === 'string');
  }

  return typeof value === 'string' ? [value] : [];
}

// What the pill of the filter shows for this value.
function summaryOf(filter: TableFilter, value: FilterValue, context: SummaryContext): FilterSummary {
  const spec = builtInFilterOf(filter);

  return (spec === undefined ? undefined : builtInSummary(spec, value, context)) ?? fallbackSummary(value);
}

function builtInSummary(
  spec: BuiltInFilterSpec,
  value: FilterValue,
  { locale, text, labels }: SummaryContext,
): FilterSummary | undefined {
  switch (spec.kind) {
    case 'text': {
      const current = textValueOf(value);

      return current === undefined ? undefined : {
        relation: ':',
        value: current.text,
        boxed: true,
        before: current.match !== 'startsWith',
        after: current.match !== 'endsWith',
      };
    }

    case 'select': {
      const options = optionsOf(spec.settings.options);

      return listSummary(
        selectedValuesOf(value).map((item) => options.find((option) => option.value === item)?.label ?? item),
      );
    }

    case 'autocomplete': {
      const values = selectedValuesOf(value);

      return values.length === 0 ? undefined : listSummary(values.map((item) => labels.get(item) ?? item));
    }

    case 'dateRange': {
      const range = dateRangeOf(value);

      return range === undefined ? undefined : { relation: ':', value: formatDateRange(range, locale) };
    }

    case 'numberRange':
      return numberRangeSummary(numberRangeOf(value), new Intl.NumberFormat(locale));

    case 'boolean':
      return typeof value === 'boolean'
        ? { relation: ':', value: text(value ? 'tableFilterYes' : 'tableFilterNo', null) }
        : undefined;
  }
}

// The labels of a list of values in a pill: all of them, or the first one and how many more.
function listSummary(labels: readonly string[]): FilterSummary {
  const joined = labels.join(', ');

  return labels.length > 1 && joined.length > LONG_SUMMARY
    ? { relation: ':', value: labels[0] ?? '', more: labels.length - 1 }
    : { relation: ':', value: joined };
}

function numberRangeSummary(
  range: NumberRangeFilterValue | undefined,
  format: Intl.NumberFormat,
): FilterSummary | undefined {
  if (range === undefined) {
    return undefined;
  }

  const { from, to } = range;

  if (from !== undefined && to !== undefined) {
    return from === to
      ? { relation: '=', value: format.format(from) }
      : { relation: '', value: `${format.format(from)}–${format.format(to)}` };
  }

  return from === undefined
    ? { relation: '≤', value: format.format(to ?? 0) }
    : { relation: '≥', value: format.format(from) };
}

// "Sep 12 – 20, 2026": the days are plain dates, so they are read and shown in UTC.
function formatDateRange({ from, to }: DateRangeFilterValue, locale: string): string {
  const format = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeZone: 'UTC' });
  const start = new Date(`${from}T00:00:00Z`);
  const end = new Date(`${to}T00:00:00Z`);

  return Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())
    ? `${from} – ${to}`
    : format.formatRange(start, end);
}

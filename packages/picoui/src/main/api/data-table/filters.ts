import type { FieldOption } from '../base.js';
import type { FilterValue } from './query.js';

export type {
  AutocompleteFilterSettings,
  DateRangeFilterValue,
  FilterOption,
  FilterProps,
  NumberRangeFilterValue,
  SelectFilterSettings,
  TextFilterMatch,
  TextFilterSettings,
  TextFilterValue,
};

type FilterProps = {
  value: FilterValue | undefined;
  onChange: (value: FilterValue | undefined) => void;
  labelledBy: string;
};

type FilterOption = string | { value: string; label: string };

type TextFilterSettings = { placeholder?: string; matchModes?: boolean };

type TextFilterMatch = 'contains' | 'startsWith' | 'endsWith';

type TextFilterValue = { text: string; match: TextFilterMatch };

type SelectFilterSettings = { options: readonly FilterOption[]; multiple?: boolean };

type DateRangeFilterValue = { from: string; to: string };

type NumberRangeFilterValue = { from?: number; to?: number };

type AutocompleteFilterSettings = {
  load: (query: string, signal: AbortSignal) => Promise<readonly FieldOption[]>;
  multiple?: boolean;
  minQueryLength?: number;
  maxChips?: number;
};

import type { FieldOption, FieldOptionLoader } from '../../common/field-option.js';
import type { FilterValue } from './query.js';

export type {
  AutocompleteFilterSettings,
  DateRangeFilterValue,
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

type TextFilterSettings = { placeholder?: string; matchModes?: boolean };

type TextFilterMatch = 'contains' | 'startsWith' | 'endsWith';

type TextFilterValue = { text: string; match: TextFilterMatch };

type SelectFilterSettings = { options: readonly (string | FieldOption)[]; multiple?: boolean };

type DateRangeFilterValue = { from: string; to: string };

type NumberRangeFilterValue = { from?: number; to?: number };

type AutocompleteFilterSettings = {
  load: FieldOptionLoader;
  multiple?: boolean;
  minQueryLength?: number;
  maxChips?: number;
};

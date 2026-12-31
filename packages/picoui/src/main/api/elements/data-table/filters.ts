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
  /**
   * The options of values that were not chosen in the list: of a saved or a default filter. Asked
   * once per value, for its label; without it, and for a value it does not give, the value shows.
   */
  optionsOf?: (values: readonly string[]) => Promise<readonly FieldOption[]>;
  multiple?: boolean;
  minQueryLength?: number;
  maxChips?: number;
};

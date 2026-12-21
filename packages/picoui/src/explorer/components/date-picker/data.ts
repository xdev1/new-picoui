import type { DatePickerSelectionMode } from '../../../main/components/shared/date-picker/index.js';

export { selectionModes };

const selectionModes: readonly DatePickerSelectionMode[] = [
  'date',
  'dates',
  'dateRange',
  'dateTime',
  'dateTimeRange',
  'time',
  'timeRange',
  'week',
  'weeks',
  'weekRange',
  'month',
  'months',
  'monthRange',
  'quarter',
  'quarters',
  'quarterRange',
  'year',
  'years',
  'yearRange',
];

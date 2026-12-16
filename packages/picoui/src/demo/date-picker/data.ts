import type { DatePickerSelectionMode } from '../../main/components/date-field/date-picker/index.js';
import { constant } from '../../main/components/shared/utils.js';

export { selectionModes };

const selectionModes: readonly DatePickerSelectionMode[] = constant([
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
]);

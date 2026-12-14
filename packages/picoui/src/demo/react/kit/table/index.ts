// The table of an app: the data table with the app's defaults (`DataTable`), its saved filters and standard actions,
// its sources through TanStack Query (`useQuerySource`, `useFindSource`), and the package's builders, hooks and types
// as they are, so an app imports the table from here only.
export type * from '../../../../main/react/index.js';
export {
  autocompleteFilter,
  booleanFilter,
  criteriaOf,
  dateColumnEditor,
  dateRangeFilter,
  generalAction,
  groupAction,
  inDateRange,
  localPage,
  localSource,
  matchesText,
  multiRowAction,
  numberRangeFilter,
  oneOf,
  pagingOf,
  selectColumnEditor,
  selectFilter,
  singleRowAction,
  sortOf,
  textColumnEditor,
  textFilter,
} from '../../../../main/react/index.js';
export type * from '../core/table-actions/api/table.js';
export { useTableActions } from '../core/table-actions/table-actions.js';
export type * from './api/find.js';
export type * from './api/saved-filters.js';
export type { DataTableProps } from './api/table.js';
export { DataTable, useSavedTableFilters } from './table.js';
export { useDataTableController } from './table-handle.js';
export { useFindSource } from './use-find-source.js';
export { useQuerySource } from './use-query-source.js';

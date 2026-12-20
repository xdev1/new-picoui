import type { ReactElement } from 'react';
import { useLayoutEffect } from 'react';

import type { SavedFilters } from 'picoui/react';
import { DataTable as BaseTable, useDataTableController as useBaseController } from 'picoui/react';

import { useSavedFilterStore, useTableDefaults } from '../core/micro-app/provider.js';
import { withoutUndefined } from '../core/utils.js';
import type { DataTableProps } from './api/table.js';
import { bindTableHandle } from './table-handle.js';
import { useSavedFilters } from './use-saved-filters.js';

export { DataTable, useSavedTableFilters };

/**
 * The data table of an app, its parts and its settings as props of one component: compact, the footer only when there
 * is something to page, the number of rows after the title, 50 rows a page, then the app's defaults (`AppRoot`'s
 * `tableDefaults`), then the table's own props. In a `app-kit__table` without a box of its own (`display: contents`):
 * the hook of the layout that lets a page's table fill the height below the header.
 */
function DataTable<Row>(
  {
    controller,
    ref,
    id,
    className,
    style,
    lang,
    density,
    layout,
    footer,
    pagerPosition,
    filterPlacement,
    striped,
    searchable,
    reloadable,
    showTotal,
    selectableGroups,
    rowActionLook,
    selectionAppearance,
    pageSize,
    pageSizeOptions,
    savedFilters,
    ...options
  }: DataTableProps<Row>,
): ReactElement {
  const table = useBaseController<Row>(options);

  const settings = withoutUndefined({
    ref,
    id,
    className,
    style,
    lang,
    density,
    layout,
    footer,
    pagerPosition,
    filterPlacement,
    striped,
    searchable,
    reloadable,
    showTotal,
    selectableGroups,
    rowActionLook,
    selectionAppearance,
    pageSize,
    pageSizeOptions,
    savedFilters,
  });

  // The app's remote control serves this table while it is mounted.
  useLayoutEffect(() => {
    if (controller === undefined) {
      return;
    }

    bindTableHandle(controller, table);

    return () => bindTableHandle(controller, null);
  }, [controller, table]);

  return (
    <div className="app-kit__table">
      <BaseTable
        density="compact"
        footer="auto"
        showTotal
        pageSize={50}
        {...useTableDefaults()}
        {...settings}
        controller={table}
      />
    </div>
  );
}

/**
 * The saved filters of one of the main tables (`table`: its name, e.g. `users`), for the data table's `savedFilters`,
 * from the store given to the `AppRoot`.
 */
function useSavedTableFilters(table: string): SavedFilters {
  return useSavedFilters(useSavedFilterStore(), table);
}

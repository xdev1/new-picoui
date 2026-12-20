import { constant } from '../components/shared/utils.js';
import type { DataTableElement } from '../index.js';

export { syncTableProps, tableDefaults };

// The table's properties that are props of its components, each with its value for "not set".
const tableDefaults = constant(
  {
    density: 'normal',
    layout: 'auto',
    footer: 'auto',
    pagerPosition: 'footer',
    filterPlacement: 'auto',
    striped: false,
    searchable: false,
    reloadable: false,
    showTotal: false,
    selectableGroups: false,
    rowActionLook: 'icon',
    selectionAppearance: 'neutral',
    pageSize: 25,
    pageSizeOptions: null,
    savedFilters: null,
  } as const satisfies Partial<Record<keyof DataTableElement, unknown>>,
);

// What each table was given last.
const appliedProps = new WeakMap<DataTableElement, Record<string, unknown>>();

/**
 * Sets the table's properties from the given props of the same names, those that are another value than the time
 * before: what the user chose meanwhile (the page size) stays.
 */
function syncTableProps(element: DataTableElement, given: object): void {
  const applied = appliedProps.get(element) ?? {};

  appliedProps.set(element, applied);

  for (const [property, unset] of Object.entries(tableDefaults)) {
    const next: unknown = Reflect.get(given, property) ?? unset;

    if (applied[property] !== next) {
      applied[property] = next;

      if (Reflect.get(element, property) !== next) {
        Reflect.set(element, property, next);
      }
    }
  }
}

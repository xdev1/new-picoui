import type { i18n as I18nInstance } from 'i18next';
import type { ReactNode } from 'react';

import type { DataTableProps } from '../../../../../../main/react/index.js';
import type { SavedFilterStore } from '../../../table/api/saved-filters.js';

export type { MicroAppProviderProps, MicroAppTableDefaults };

/** The settings of every table of the app (`DataTable`), where a table has no prop of its own. */
type MicroAppTableDefaults = Pick<
  DataTableProps<unknown>,
  'density' | 'footer' | 'showTotal' | 'pageSize' | 'pageSizeOptions' | 'searchable' | 'reloadable'
>;

/** The props of the app-kit package's internal provider (`AppRoot` gives them). */
type MicroAppProviderProps = {
  /** The app's i18next instance (MessageFormat 2, with `appKitResources`). */
  i18n: I18nInstance;
  /** The store of the tables' saved filters (`useSavedTableFilters`). */
  savedFilters?: SavedFilterStore;
  /**
   * The message of a form whose `submit` threw (the form dialog's note): a text, or a key of the app's namespace.
   * Without it, or `undefined` from it: the `Error`'s message, else the generic one.
   */
  formErrorMessage?: (error: unknown) => string | undefined;
  /** The settings of every table of the app, e.g. `{ searchable: true, reloadable: true }`. */
  tableDefaults?: MicroAppTableDefaults;
  children: ReactNode;
};

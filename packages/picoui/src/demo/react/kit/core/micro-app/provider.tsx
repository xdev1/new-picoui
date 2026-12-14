import type { ReactElement } from 'react';
import { createContext, useContext, useMemo } from 'react';
import { I18nextProvider } from 'react-i18next';

import type { SavedFilterStore } from '../../table/api/saved-filters.js';
import type { MicroAppProviderProps } from './api/provider.js';

export { MicroAppProvider, useFormErrorMessage, useSavedFilterStore, useTableDefaults };

type MicroAppContextValue = Pick<MicroAppProviderProps, 'savedFilters' | 'formErrorMessage' | 'tableDefaults'>;

const MicroAppContext = /* @__PURE__ */ createContext<MicroAppContextValue>({});

/**
 * What the building blocks get from the app, around the whole app: its i18next instance (for the texts, `appKit`,
 * `dataTable`, `formValidation`, …, and the app's own: the forms' labels), the store of the tables' saved filters, the
 * message of a failed form.
 */
function MicroAppProvider(
  { i18n, savedFilters, formErrorMessage, tableDefaults, children }: MicroAppProviderProps,
): ReactElement {
  const value = useMemo(
    () => ({ savedFilters, formErrorMessage, tableDefaults }),
    [savedFilters, formErrorMessage, tableDefaults],
  );

  return (
    <I18nextProvider i18n={i18n}>
      <MicroAppContext.Provider value={value}>{children}</MicroAppContext.Provider>
    </I18nextProvider>
  );
}

function useSavedFilterStore(): SavedFilterStore {
  const store = useContext(MicroAppContext).savedFilters;

  if (store === undefined) {
    throw new Error('useSavedTableFilters: no `savedFilters` given to the AppRoot around it.');
  }

  return store;
}

// The settings of every table of the app (none: the app-kit package's own).
function useTableDefaults(): MicroAppProviderProps['tableDefaults'] {
  return useContext(MicroAppContext).tableDefaults;
}

// The message of a failed form: the app's, else the `Error`'s.
function useFormErrorMessage(): (error: unknown) => string | undefined {
  const formErrorMessage = useContext(MicroAppContext).formErrorMessage;

  return useMemo(
    () => (error: unknown) => formErrorMessage?.(error) ?? (error instanceof Error ? error.message : undefined),
    [formErrorMessage],
  );
}

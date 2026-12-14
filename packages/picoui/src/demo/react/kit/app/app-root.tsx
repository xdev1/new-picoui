import '../kit.css';
import type { ReactElement } from 'react';
import { useMemo } from 'react';

import { AppRoot as UiRoot } from '../../../../main/react/index.js';
import { i18nAdapterOf } from '../core/micro-app/i18n-adapter.js';
import { MicroAppProvider } from '../core/micro-app/provider.js';
import type { AppRootProps } from './api/root.js';

export { AppRoot };

/**
 * The root of an app, around the whole app: the package's root (the look, the dialogs and the toasts) with the texts
 * of the app's i18next instance (the package's and the app's own), the store of the tables' saved filters, the tables'
 * defaults, the message of a failed form. What is the app's own (its router, TanStack Query, its services) goes inside
 * or around it.
 */
function AppRoot(
  { theme, i18n, savedFilters, formErrorMessage, tableDefaults, children }: AppRootProps,
): ReactElement {
  const adapter = useMemo(() => i18nAdapterOf(i18n), [i18n]);

  return (
    <MicroAppProvider
      i18n={i18n}
      savedFilters={savedFilters}
      formErrorMessage={formErrorMessage}
      tableDefaults={tableDefaults}
    >
      <UiRoot i18n={adapter} theme={theme}>{children}</UiRoot>
    </MicroAppProvider>
  );
}

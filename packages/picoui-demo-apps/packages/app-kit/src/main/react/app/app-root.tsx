import '../kit.css';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactElement, ReactNode } from 'react';
import { useMemo, useState } from 'react';

import type { I18nAdapter, Theme } from 'picoui/react';
import { AppRoot as UiRoot } from 'picoui/react';

import type { DataProvider, FileStore, SavedFilterStore, UserProvider } from '../../api/index.js';
import type { AppSpec } from '../api/index.js';
import { KitContext } from '../shared/context.js';

export type { AppRootProps };
export { AppRoot };

/** The props of `AppRoot`. */
type AppRootProps = {
  /** The app's definition (`defineApp()`). */
  app: AppSpec;
  /** The backend. */
  data: DataProvider;
  /** The files' port. */
  files?: FileStore;
  /** The current user's port. */
  user?: UserProvider;
  /** The port of the lists' saved filters; without one, no filter is saved. */
  savedFilters?: SavedFilterStore;
  /** The texts: the kit's, the app's, picoui's. Without one, English. */
  i18n?: I18nAdapter;
  /** picoui's theme; without one, the provider's around, else the default. */
  theme?: Theme;
  children?: ReactNode;
};

/**
 * The root of an app on the kit, around all of it: its definition and its ports for the kit's parts, the cache of
 * its data (TanStack Query, inside the kit), and picoui's root (the theme, the texts, the dialogs, the toasts).
 */
function AppRoot({ app, data, files, user, savedFilters, i18n, theme, children }: AppRootProps): ReactElement {
  const [client] = useState(
    () => new QueryClient({ defaultOptions: { queries: { refetchOnWindowFocus: false } } }),
  );
  const value = useMemo(
    () => ({ app, data, files, user, savedFilters, i18n }),
    [app, data, files, user, savedFilters, i18n],
  );

  return (
    <KitContext.Provider value={value}>
      <QueryClientProvider client={client}>
        <UiRoot {...(i18n === undefined ? {} : { i18n })} {...(theme === undefined ? {} : { theme })}>
          {children}
        </UiRoot>
      </QueryClientProvider>
    </KitContext.Provider>
  );
}

import type { DataProvider, FileStore } from 'domain-spec';
import type { ReactElement, ReactNode } from 'react';
import { useEffect, useInsertionEffect, useMemo, useState } from 'react';

import type { I18nAdapter, Theme } from 'picoui/react';
import { AppRoot as UiRoot } from 'picoui/react';

import type { SavedFilterStore, UserProvider } from '../../api/index.js';
import { createDataCache } from '../../data/data-cache.js';
import type { HashRouter } from '../../router/hash-router.js';
import { addKitStyles } from '../../shared/kit-styles.js';
import type { AppSpec } from '../api/index.js';
import { KitContext } from '../shared/context.js';
import { RouterContext, SetRouterContext } from './use-router.js';

export type { AppRootProps };
export { AppRoot };

/** The props of `AppRoot`. */
type AppRootProps = {
  /** The app's definition (`defineApp()`). */
  app: AppSpec;
  /** The backend: one object for the app's life, as another one starts with nothing loaded. */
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
 * its data, and picoui's root (the theme, the texts, the dialogs, the toasts).
 */
function AppRoot({ app, data, files, user, savedFilters, i18n, theme, children }: AppRootProps): ReactElement {
  const { domain } = app;
  // biome-ignore lint/correctness/useExhaustiveDependencies: what one backend gave is not another's.
  const cache = useMemo(() => createDataCache(domain), [domain, data]);

  // Here, as the content of the dialogs is rendered outside the AppRouter.
  const [router, setRouter] = useState<HashRouter>();

  useInsertionEffect(() => addKitStyles(document), []);
  useEffect(() => cache.connect(), [cache]);

  const value = useMemo(
    () => ({ app, data, cache, files, user, savedFilters, i18n }),
    [app, data, cache, files, user, savedFilters, i18n],
  );

  return (
    <KitContext.Provider value={value}>
      <SetRouterContext value={setRouter}>
        <RouterContext value={router}>
          <UiRoot {...(i18n === undefined ? {} : { i18n })} {...(theme === undefined ? {} : { theme })}>
            {children}
          </UiRoot>
        </RouterContext>
      </SetRouterContext>
    </KitContext.Provider>
  );
}

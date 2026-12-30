import type { DataProvider, FileStore } from 'domain-spec';
import { createContext, useContext } from 'react';

import type { I18nAdapter } from 'picoui/react';

import type { SavedFilterStore, UserProvider } from '../../api/index.js';
import type { DataCache } from '../../data/data-cache.js';
import type { AppSpec } from '../api/index.js';

export type { KitContextValue };
export { KitContext, useKit };

/** What the kit's parts get from the `AppRoot`: the app's definition, its ports, its i18n. */
type KitContextValue = {
  readonly app: AppSpec | undefined;
  readonly data: DataProvider | undefined;
  /** The data as it was loaded from it. */
  readonly cache: DataCache | undefined;
  readonly files: FileStore | undefined;
  readonly user: UserProvider | undefined;
  readonly savedFilters: SavedFilterStore | undefined;
  readonly i18n: I18nAdapter | undefined;
};

const KitContext = /* @__PURE__ */ createContext<KitContextValue>({
  app: undefined,
  data: undefined,
  cache: undefined,
  files: undefined,
  user: undefined,
  savedFilters: undefined,
  i18n: undefined,
});

function useKit(): KitContextValue {
  return useContext(KitContext);
}

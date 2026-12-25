import './file-center.css';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { RouterProvider } from '@tanstack/react-router';

import type { Theme } from 'picoui/react';

import { AppRoot } from '../../kit/index.js';
import type { FileRepository, FolderRepository, SavedFilterRepository } from '../domain/index.js';
import type { BrowserService } from '../features/browser/index.js';
import { BrowserServiceContext, createBrowserService } from '../features/browser/index.js';
import { i18n } from '../shared/lib/i18n.js';
import type { createAppRouter, createHostedRouter } from './router.js';

export type { FileCenterData };
export { App as FileCenterApp, createFileCenterData };

// The File Center: storages, folders and files, like a file manager. TanStack Router, TanStack Query, the building
// blocks of the demo's kit (`kit/`) on this package's React components: a data table for a folder's contents, the
// dialogs and toasts, a file upload; the layout is the app's own CSS. Built like a larger data-driven app: the domain
// (entities, queries, repository interfaces), the repositories' implementations (`infra/in-memory/`, `infra/http/`), a
// service per feature, and the app that wires them.

// What the app works on: the feature's service on the repositories, with a query client of its own.
type FileCenterData = {
  readonly queryClient: QueryClient;
  readonly service: BrowserService;
  readonly savedFilters: SavedFilterRepository;
};

type Repositories = { folders: FolderRepository; files: FileRepository };

const createFileCenterData = (repositories: Repositories, savedFilters: SavedFilterRepository): FileCenterData => ({
  queryClient: new QueryClient({ defaultOptions: { queries: { staleTime: 30_000, retry: false } } }),
  service: createBrowserService(repositories),
  savedFilters,
});

// What every table of the app shares; a table says only what differs.
const tableDefaults = { searchable: true, reloadable: true, pageSizeOptions: [25, 50, 100] } as const;

type AppProps = {
  data: FileCenterData;
  router: ReturnType<typeof createAppRouter>['router'] | ReturnType<typeof createHostedRouter>;
  /** Without one, the look of the provider around the app. */
  theme?: Theme;
};

// The app: the kit's root (the dialogs, toasts and tables, their texts, the saved filters) with the app's i18next,
// inside it the router.
function App({ data: { queryClient, service, savedFilters }, router, theme }: AppProps) {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserServiceContext.Provider value={service}>
        <AppRoot
          i18n={i18n}
          {...(theme === undefined ? {} : { theme })}
          savedFilters={savedFilters}
          tableDefaults={tableDefaults}
        >
          <div className="file-center">
            <RouterProvider router={router} />
          </div>
        </AppRoot>
      </BrowserServiceContext.Provider>
    </QueryClientProvider>
  );
}

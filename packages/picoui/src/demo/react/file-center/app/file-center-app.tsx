import './file-center.css';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { RouterProvider } from '@tanstack/react-router';

import { constant } from '../../../../main/components/shared/utils.js';
import { AppRoot } from '../../kit/index.js';
import { BrowserServiceContext, createBrowserService } from '../features/browser/index.js';
import { createInMemoryRepositories, createInMemorySavedFilters } from '../infra/in-memory/index.js';
import { i18n } from '../shared/lib/i18n.js';
import type { createAppRouter } from './router.js';

export { App as FileCenterApp };

// The File Center: storages, folders and files, like a file manager. TanStack Router, TanStack Query, the building
// blocks of the demo's kit (`kit/`) on this package's React components: a data table for a folder's contents, the
// dialogs and toasts, a file upload; the layout is the app's own CSS. Built like a larger data-driven app: the domain
// (entities, queries, repository interfaces), the repositories' in-memory implementation (`infra/in-memory/`), a
// service per feature, and the app that wires them.

// The wiring: the in-memory repositories, the feature's service on them, one query client.
const queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: 30_000, retry: false } } });
const service = createBrowserService(createInMemoryRepositories());
const savedFilters = createInMemorySavedFilters();

// What every table of the app shares; a table says only what differs.
const TABLE_DEFAULTS = constant({ searchable: true, reloadable: true, pageSizeOptions: [25, 50, 100] });

type AppProps = {
  router: ReturnType<typeof createAppRouter>['router'];
};

// The app: the kit's root (the dialogs, toasts and tables, their texts, the saved filters) with the app's i18next,
// inside it the router.
function App({ router }: AppProps) {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserServiceContext.Provider value={service}>
        <AppRoot i18n={i18n} savedFilters={savedFilters} tableDefaults={TABLE_DEFAULTS}>
          <div className="file-center">
            <RouterProvider router={router} />
          </div>
        </AppRoot>
      </BrowserServiceContext.Provider>
    </QueryClientProvider>
  );
}

import './board-manager.css';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { RouterProvider } from '@tanstack/react-router';
import type { ReactNode } from 'react';

import { AppRoot } from '../../kit/index.js';
import { BoardServiceContext, createBoardService } from '../features/boards/board-data.js';
import { createMeetingService, MeetingServiceContext } from '../features/meetings/meeting-data.js';
import { createMemberService, MemberServiceContext } from '../features/members/member-data.js';
import { OrganizationServiceContext } from '../features/organizations/organization-data.js';
import { createInMemoryRepositories } from '../infra/in-memory/index.js';
import { formErrorMessage } from '../shared/lib/form-error.js';
import { i18n } from '../shared/lib/i18n/index.js';
import { withChanges } from '../shared/lib/with-changes.js';
import { PAGE_SIZE_OPTIONS } from '../shared/shared.js';
import type { createAppRouter } from './router.js';

export { App as BoardManagerApp };

// A board manager: boards and committees, their meetings, agendas, minutes and documents. TanStack Router, TanStack
// Query, the building blocks of the demo's kit (`kit/`) on this package's React components: data tables for every
// list, the dialogs and toasts, a file upload for the documents of a meeting; the layout is the app's own CSS. The
// server is fake (`infra/in-memory/`), the data lives in memory.

// The services of the features, over the in-memory repositories (the only place that chooses the implementation).
// The reads of the app (TanStack Query), one cache for the app's data: after every change, all of them again (a change
// of one feature's data may show in another's, e.g. a deleted board takes its meetings with it).
const queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: 30_000, retry: false } } });
const changed = () => void queryClient.invalidateQueries();

const repositories = createInMemoryRepositories();
const services = {
  boards: createBoardService(repositories, changed),
  members: createMemberService(repositories, changed),
  organizations: withChanges(repositories.organizations, ['create', 'update', 'delete'], changed),
  meetings: createMeetingService(repositories, changed),
};

type ServicesProps = {
  children: ReactNode;
};

// The features' services and the query client, around everything (the dialogs' content too: it reads through them).
function Services({ children }: ServicesProps) {
  return (
    <QueryClientProvider client={queryClient}>
      <BoardServiceContext.Provider value={services.boards}>
        <MemberServiceContext.Provider value={services.members}>
          <OrganizationServiceContext.Provider value={services.organizations}>
            <MeetingServiceContext.Provider value={services.meetings}>
              {children}
            </MeetingServiceContext.Provider>
          </OrganizationServiceContext.Provider>
        </MemberServiceContext.Provider>
      </BoardServiceContext.Provider>
    </QueryClientProvider>
  );
}

// Every table searchable and reloadable, with the app's page sizes, unless it says otherwise.
const TABLE_DEFAULTS = { searchable: true, reloadable: true, pageSizeOptions: PAGE_SIZE_OPTIONS };

type AppProps = {
  router: ReturnType<typeof createAppRouter>['router'];
};

// The app: the kit's root (the forms, dialogs, toasts and tables, their texts, the saved filters) with the app's
// i18next inside it the router.
function App({ router }: AppProps) {
  return (
    <Services>
      <AppRoot
        i18n={i18n}
        savedFilters={repositories.savedFilters}
        formErrorMessage={formErrorMessage}
        tableDefaults={TABLE_DEFAULTS}
      >
        <div className="board-manager">
          <RouterProvider router={router} />
        </div>
      </AppRoot>
    </Services>
  );
}

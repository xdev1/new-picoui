import './organizer.css';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { RouterProvider } from '@tanstack/react-router';
import { useState } from 'react';

import { AppRoot } from '../../kit/index.js';
import { i18n } from '../shared/i18n.js';
import { CloseContext } from './close-context.js';
import type { createAppRouter } from './router.js';
import type { OrganizerSources } from './sources.js';
import { SourcesContext } from './sources.js';

export { OrganizerApp };

type OrganizerAppProps = {
  router: ReturnType<typeof createAppRouter>['router'];
  sources: OrganizerSources;
  close?: () => void;
};

// A request that fails is not made again by itself: a mail server that refuses the password would be asked four times.
const createQueryClient = () => new QueryClient({ defaultOptions: { queries: { retry: false } } });

// The organizer: the kit's root (the building blocks' texts) with the app's i18next, inside it what the sources
// gave (TanStack Query's cache, the app's own) and the router.
function OrganizerApp({ router, sources, close }: OrganizerAppProps) {
  const [queryClient] = useState(createQueryClient);

  return (
    <AppRoot i18n={i18n}>
      <QueryClientProvider client={queryClient}>
        <SourcesContext value={sources}>
          <CloseContext value={close}>
            <div className="organizer">
              <RouterProvider router={router} />
            </div>
          </CloseContext>
        </SourcesContext>
      </QueryClientProvider>
    </AppRoot>
  );
}

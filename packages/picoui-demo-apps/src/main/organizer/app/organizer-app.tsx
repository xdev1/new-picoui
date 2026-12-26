import './organizer.css';
import { RouterProvider } from '@tanstack/react-router';

import { AppRoot } from '../../kit/index.js';
import { i18n } from '../shared/i18n.js';
import { CloseContext } from './close-context.js';
import type { createAppRouter } from './router.js';

export { OrganizerApp };

type OrganizerAppProps = {
  router: ReturnType<typeof createAppRouter>['router'];
  close?: () => void;
};

// The organizer: the kit's root (the building blocks' texts) with the app's i18next, inside it the router.
function OrganizerApp({ router, close }: OrganizerAppProps) {
  return (
    <AppRoot i18n={i18n}>
      <CloseContext value={close}>
        <div className="organizer">
          <RouterProvider router={router} />
        </div>
      </CloseContext>
    </AppRoot>
  );
}

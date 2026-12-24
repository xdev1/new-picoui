import './time-tracker.css';
import { RouterProvider } from '@tanstack/react-router';

import { AppRoot } from '../../kit/index.js';
import { i18n } from '../shared/i18n.js';
import type { createAppRouter } from './router.js';

export { TimeTrackerApp };

type TimeTrackerAppProps = {
  router: ReturnType<typeof createAppRouter>['router'];
};

// The time tracker: the kit's root (the building blocks' texts) with the app's i18next, inside it the router.
function TimeTrackerApp({ router }: TimeTrackerAppProps) {
  return (
    <AppRoot i18n={i18n}>
      <div className="time-tracker">
        <RouterProvider router={router} />
      </div>
    </AppRoot>
  );
}

import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  useNavigate,
} from '@tanstack/react-router';
import { use } from 'react';

import { Button, Tooltip } from 'picoui/react';

import { AppFrame, mirrorInHash, pathFromHash } from '../../kit/index.js';
import { AccountsPage } from '../features/accounts/accounts-page.js';
import { CalendarPage } from '../features/calendar/calendar-page.js';
import { ContactsPage } from '../features/contacts/contacts-page.js';
import { MailPage } from '../features/mail/mail-page.js';
import { TasksPage } from '../features/tasks/tasks-page.js';
import { appIcons, iconImages } from '../shared/icons.js';
import { CloseContext } from './close-context.js';

export { createAppRouter };

// The app's modules, which its frame shows.
const modules = [
  { to: '/', label: 'Mail', icon: iconImages.mail, exact: true },
  { to: '/contacts', label: 'Address book', icon: iconImages.contacts },
  { to: '/calendar', label: 'Calendar', icon: iconImages.calendar },
  { to: '/tasks', label: 'Tasks', icon: iconImages.tasks },
] as const;

// The modules are always a rail of their icons: the organizer has no menu to choose another place for them. The icon
// at the header's end leads to the accounts, which are no module: they are the settings of all of them.
function Layout() {
  const close = use(CloseContext);
  const navigate = useNavigate();

  return (
    <div className="organizer__app">
      <AppFrame
        icon={appIcons.app}
        title="Organizer"
        nav="rail"
        modules={modules}
        actions={
          <Tooltip text="Accounts">
            <Button type="button" variant="subtle" onClick={() => void navigate({ to: '/accounts' })}>
              {appIcons.accounts}
            </Button>
          </Tooltip>
        }
        onClose={close}
      >
        <Outlet />
      </AppFrame>
    </div>
  );
}

const rootRoute = createRootRoute({ component: Layout, notFoundComponent: MailPage });
const mailRoute = createRoute({ getParentRoute: () => rootRoute, path: '/', component: MailPage });
const contactsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/contacts',
  staticData: { crumb: () => 'Address book' },
  component: ContactsPage,
});
const calendarRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/calendar',
  staticData: { crumb: () => 'Calendar' },
  component: CalendarPage,
});
const tasksRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/tasks',
  staticData: { crumb: () => 'Tasks' },
  component: TasksPage,
});
const accountsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/accounts',
  staticData: { crumb: () => 'Accounts' },
  component: AccountsPage,
});

const routeTree = rootRoute.addChildren([mailRoute, contactsRoute, calendarRoute, tasksRoute, accountsRoute]);

const createOrganizerRouter = (path: string) =>
  createRouter({ routeTree, history: createMemoryHistory({ initialEntries: [path] }) });

// The routes live in memory and are mirrored in the URL hash after a prefix (`#organizer/tasks`), so a reload opens the
// same page; the browser's Back and Forward step through them.
function createAppRouter(element: HTMLElement, hashPrefix: string) {
  const prefix = `#${hashPrefix}`;
  const router = createOrganizerRouter(pathFromHash(prefix) ?? '/');
  const stopMirror = mirrorInHash(router, element, prefix);

  return { router, dispose: stopMirror };
}

import { createMemoryHistory, createRootRoute, createRoute, createRouter, Outlet } from '@tanstack/react-router';

import { AppFrame, FrameNavMenu, mirrorInHash, pathFromHash, useFrameNav } from '../../kit/index.js';
import { ProjectsPage } from '../features/projects/projects-page.js';
import { ReportsPage } from '../features/reports/reports-page.js';
import { TimesheetPage } from '../features/timesheet/timesheet-page.js';
import { TrackerPage } from '../features/tracker/tracker-page.js';
import { appIcons, iconImages } from '../shared/icons.js';

export { createAppRouter };

// The app's modules, which its frame shows.
const modules = [
  { to: '/', label: 'Tracker', icon: iconImages.tracker, exact: true },
  { to: '/timesheet', label: 'Timesheet', icon: iconImages.timesheet },
  { to: '/reports', label: 'Reports', icon: iconImages.reports },
  { to: '/projects', label: 'Projects', icon: iconImages.folder },
] as const;

function Layout() {
  const [nav, setNav] = useFrameNav('time-tracker:navigation');

  return (
    <div className="time-tracker__app">
      <AppFrame
        icon={appIcons.app}
        title="Time tracker"
        nav={nav}
        modules={modules}
        actions={<FrameNavMenu nav={nav} onChange={setNav} icon={appIcons.settings} />}
      >
        <Outlet />
      </AppFrame>
    </div>
  );
}

const rootRoute = createRootRoute({ component: Layout, notFoundComponent: TrackerPage });
const trackerRoute = createRoute({ getParentRoute: () => rootRoute, path: '/', component: TrackerPage });
const timesheetRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/timesheet',
  staticData: { crumb: () => 'Timesheet' },
  component: TimesheetPage,
});
const reportsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/reports',
  staticData: { crumb: () => 'Reports' },
  component: ReportsPage,
});
const projectsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/projects',
  staticData: { crumb: () => 'Projects' },
  component: ProjectsPage,
});

const routeTree = rootRoute.addChildren([trackerRoute, timesheetRoute, reportsRoute, projectsRoute]);

const createTimeTrackerRouter = (path: string) =>
  createRouter({ routeTree, history: createMemoryHistory({ initialEntries: [path] }) });

// The routes live in memory and are mirrored in the URL hash after a prefix (`#time-tracker/reports`), so a reload
// opens the same page; the browser's Back and Forward step through them.
function createAppRouter(element: HTMLElement, hashPrefix: string) {
  const prefix = `#${hashPrefix}`;
  const router = createTimeTrackerRouter(pathFromHash(prefix) ?? '/');
  const stopMirror = mirrorInHash(router, element, prefix);

  return { router, dispose: stopMirror };
}

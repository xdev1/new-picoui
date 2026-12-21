import { createRootRoute, Outlet } from '@tanstack/react-router';

import { AppFrame } from '../../kit/index.js';
import { useTranslate } from '../shared/lib/i18n/index.js';
import { appIcons, iconImages } from '../shared/shared.js';
import { NotFound } from '../shared/ui/not-found.js';

// The app: its frame (the app icon, the title, the modules, the breadcrumb) and the page of the route. The modules in a
// column at the start where the frame is wide enough for it, else as tabs (`nav="auto"`): the app may be embedded in a
// page with content around it, where there is little horizontal space.
export const Route = createRootRoute({ component: Layout, notFoundComponent: () => <NotFound /> });

function Layout() {
  const t = useTranslate();
  const modules = [
    { to: '/', label: t('shell.overview'), icon: iconImages.overview, exact: true },
    { to: '/boards', label: t('modules.boards'), icon: iconImages.boards },
    { to: '/meetings', label: t('modules.meetings'), icon: iconImages.meetings },
    { to: '/members', label: t('modules.members'), icon: iconImages.members },
    { to: '/organizations', label: t('modules.organizations'), icon: iconImages.organizations },
  ];

  return (
    <div className="board-manager__app">
      <AppFrame icon={appIcons.app} title={t('shell.appName')} nav="auto" modules={modules}>
        <main className="board-manager__main">
          <Outlet />
        </main>
      </AppFrame>
    </div>
  );
}

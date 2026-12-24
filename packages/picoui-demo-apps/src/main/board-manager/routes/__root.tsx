import { createRootRoute, Outlet } from '@tanstack/react-router';

import { AppFrame, FrameNavMenu, useFrameNav } from '../../kit/index.js';
import { useTranslate } from '../shared/lib/i18n/index.js';
import { appIcons, iconImages } from '../shared/shared.js';
import { NotFound } from '../shared/ui/not-found.js';

// The app: its frame (the app icon, the title, the modules, the breadcrumb) and the page of the route. The modules are
// at first a rail of their icons (`nav="rail"`): the app may be embedded in a page with content around it, where
// there is little horizontal space. The user may choose another place in the settings' menu.
export const Route = createRootRoute({ component: Layout, notFoundComponent: () => <NotFound /> });

function Layout() {
  const t = useTranslate();
  const [nav, setNav] = useFrameNav('board-manager:navigation');
  const modules = [
    { to: '/', label: t('shell.overview'), icon: iconImages.overview, exact: true },
    { to: '/boards', label: t('modules.boards'), icon: iconImages.boards },
    { to: '/meetings', label: t('modules.meetings'), icon: iconImages.meetings },
    { to: '/members', label: t('modules.members'), icon: iconImages.members },
    { to: '/organizations', label: t('modules.organizations'), icon: iconImages.organizations },
  ];

  const settings = (
    <FrameNavMenu
      nav={nav}
      onChange={setNav}
      icon={appIcons.settings}
      texts={{
        settings: t('shell.settings'),
        navigation: t('shell.navigation'),
        navs: {
          tabs: t('shell.navs.tabs'),
          tree: t('shell.navs.tree'),
          rail: t('shell.navs.rail'),
          'rail-minimal': t('shell.navs.rail-minimal'),
          auto: t('shell.navs.auto'),
        },
      }}
    />
  );

  return (
    <div className="board-manager__app">
      <AppFrame icon={appIcons.app} title={t('shell.appName')} nav={nav} modules={modules} actions={settings}>
        <main className="board-manager__main">
          <Outlet />
        </main>
      </AppFrame>
    </div>
  );
}

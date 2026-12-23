import { createRootRoute, Outlet } from '@tanstack/react-router';

import { MenuButton } from 'picoui/react';

import { AppFrame } from '../../kit/index.js';
import { useTranslate } from '../shared/lib/i18n/index.js';
import { frameNavs, useFrameNav } from '../shared/lib/use-frame-nav.js';
import { appIcons, iconImages } from '../shared/shared.js';
import { NotFound } from '../shared/ui/not-found.js';

// The app: its frame (the app icon, the title, the modules, the breadcrumb) and the page of the route. The modules are
// at first a rail of their icons (`nav="rail-minimal"`): the app may be embedded in a page with content around it, where
// there is little horizontal space. The user may choose another place in the settings' menu.
export const Route = createRootRoute({ component: Layout, notFoundComponent: () => <NotFound /> });

function Layout() {
  const t = useTranslate();
  const [nav, setNav] = useFrameNav();
  const modules = [
    { to: '/', label: t('shell.overview'), icon: iconImages.overview, exact: true },
    { to: '/boards', label: t('modules.boards'), icon: iconImages.boards },
    { to: '/meetings', label: t('modules.meetings'), icon: iconImages.meetings },
    { to: '/members', label: t('modules.members'), icon: iconImages.members },
    { to: '/organizations', label: t('modules.organizations'), icon: iconImages.organizations },
  ];

  const settings = (
    <MenuButton
      variant="subtle"
      placement="bottom-end"
      chevronless
      aria-label={t('shell.settings')}
      items={[
        {
          label: t('shell.navigation'),
          items: frameNavs.map((each) => ({
            kind: 'radio',
            label: t(`shell.navs.${each}`),
            checked: each === nav,
            onSelect: () => setNav(each),
          })),
        },
      ]}
    >
      {appIcons.settings}
    </MenuButton>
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

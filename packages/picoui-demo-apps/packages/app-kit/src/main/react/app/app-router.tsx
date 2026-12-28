import type { ComponentType, ReactElement, ReactNode } from 'react';
import { Suspense, useEffect, useState } from 'react';

import type { AppFrameModule } from 'picoui/react';
import { AppFrame, MenuButton, StatusView } from 'picoui/react';

import type { FramePage } from '../../app/app-frame.js';
import { createAppFrame } from '../../app/app-frame.js';
import type { HashRouter } from '../../router/hash-router.js';
import { createHashRouter } from '../../router/hash-router.js';
import { pathFrom } from '../../router/paths.js';
import type { AppSpec } from '../api/index.js';
import { useWatch } from '../data/queries.js';
import { EntityList } from '../list/entity-list.js';
import { RecordPage } from '../record/record-page.js';
import { AppIconView } from '../shared/app-icon.js';
import { useKit } from '../shared/context.js';
import { SettingsIcon } from '../shared/icons.js';
import { useViewKit } from '../shared/use-view-kit.js';
import { useKitTexts } from '../texts/use-kit-texts.js';
import { PageBoundary } from './page-boundary.js';
import { RouterContext } from './use-router.js';

export type { AppRouterProps };
export { AppRouter };

type AppRouterProps = {
  /**
   * The start of the app's routes in the page's hash (`board-manager`: `#board-manager/meetings/m1`), for an app in a
   * page that uses the hash itself. Without it: the whole hash (`#/meetings/m1`).
   */
  hashPrefix?: string;
  /** The app's element in the page: the hash is written only while it is shown. */
  element?: HTMLElement;
};

/** The app's pages, from its definition, in picoui's app frame (see `createAppFrame()`). */
function AppRouter({ hashPrefix, element }: AppRouterProps): ReactElement | null {
  const { app } = useKit();
  const [router, setRouter] = useState<HashRouter | null>(null);

  useEffect(() => {
    if (app === undefined) {
      return;
    }

    const [first] = Object.keys(app.modules);
    const created = createHashRouter({
      prefix: hashPrefix,
      element,
      start: app.home !== undefined || first === undefined ? '/' : pathFrom(first),
    });

    setRouter(created);

    return created.destroy;
  }, [app, hashPrefix, element]);

  return router === null || app === undefined ? null : (
    <RouterContext value={router}>
      <Shell app={app} />
    </RouterContext>
  );
}

function Shell({ app }: { app: AppSpec }) {
  const kit = useViewKit();
  const [model] = useState(() => createAppFrame(kit, app));

  model.update(kit, app);

  const { path, modules, active, crumbs, nav, settings, canBack, canForward, page } = useWatch(model);
  const { router } = kit;

  return (
    <AppFrame
      heading={app.title}
      // An icon is an `AppIcon`, as the app's definition has it.
      modules={modules as readonly AppFrameModule[]}
      active={active}
      nav={nav}
      {...(app.icon === undefined ? {} : { icon: <AppIconView icon={app.icon} fill /> })}
      end={
        <MenuButton
          variant="subtle"
          placement="bottom-end"
          chevronless
          aria-label={settings.label}
          items={settings.items}
        >
          <SettingsIcon />
        </MenuButton>
      }
      homeHref="/"
      crumbs={crumbs}
      back={canBack ? {} : null}
      forward={canForward ? {} : null}
      onNavigate={(href) => router.navigate(href)}
      onBack={router.back}
      onForward={router.forward}
    >
      <main className="app-kit__page">
        <PageBoundary path={path}>
          <Suspense>
            <Page page={page} />
          </Suspense>
        </PageBoundary>
      </main>
    </AppFrame>
  );
}

function Page({ page }: { page: FramePage<ReactNode> }) {
  const texts = useKitTexts();

  switch (page.kind) {
    case 'list':
      return <EntityList key={page.key} {...page.list} />;

    case 'record':
      return <RecordPage key={page.key} {...page.record} />;

    case 'own': {
      const Own = page.component as ComponentType;

      return <Own />;
    }

    case 'not-found':
      return <StatusView kind="not-found" heading={texts.kit('notFoundTitle')} />;
  }
}

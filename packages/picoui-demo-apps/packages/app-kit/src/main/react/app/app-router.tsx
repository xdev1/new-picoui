import type { AnyRouter, RouterHistory } from '@tanstack/react-router';
import {
  createHashHistory,
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  RouterProvider,
  redirect,
  useMatches,
  useParams,
  useRouter,
} from '@tanstack/react-router';
import type { ReactElement, ReactNode } from 'react';
import { useEffect, useState } from 'react';

import type { AppFrameModule, IconContent } from 'picoui/react';
import { AppFrame, StatusView } from 'picoui/react';

import type { AnyEntity } from '../../api/index.js';
import { textKey } from '../../shared/utils.js';
import type { KitTexts } from '../../texts/texts.js';
import type { AppIcon, AppSpec } from '../api/index.js';
import { useRecord } from '../data/queries.js';
import { EntityList } from '../list/entity-list.js';
import { recordTitle } from '../record/flows.js';
import { RecordPage } from '../record/record-page.js';
import { AppIconView } from '../shared/app-icon.js';
import { useKit } from '../shared/context.js';
import { useKitTexts } from '../texts/use-kit-texts.js';
import { FrameNavMenu, useFrameNav } from './frame-nav.js';
import { mirrorInHash, pathFromHash } from './hash-history.js';
import { useHistoryPosition } from './history.js';
import { pathFrom, useHref } from './navigation.js';

export type { AppRouterProps };
export { AppRouter };

type AppRouterProps = {
  /**
   * The start of the app's routes in the page's hash (`board-manager`: `#board-manager/meetings/m1`), for an app in a
   * page that uses the hash itself: its routes in memory, mirrored there. Without it: the whole hash (`#/meetings/m1`).
   */
  hashPrefix?: string;
  /** The app's element in the page, with `hashPrefix`: written to the hash only while it is shown. */
  element?: HTMLElement;
};

/**
 * The app's pages, from its definition: the start page (`/`), a module's list (`/meetings`) or page of the app's own,
 * a record's page with its tab (`/meetings/m1/agenda`) or a page below one of the app's own (`/settings/users`), in
 * picoui's app frame (the modules, the crumbs, Back and Forward). TanStack Router inside, its routes made in code,
 * untyped: the kit's links are typed by the entities.
 */
function AppRouter({ hashPrefix, element }: AppRouterProps): ReactElement | null {
  const { app } = useKit();
  const [router, setRouter] = useState<AnyRouter | null>(null);

  useEffect(() => {
    if (app === undefined) {
      return;
    }

    const created = routerOf(app, hashPrefix);
    const dispose = hashPrefix !== undefined && element !== undefined
      ? mirrorInHash(created, element, `#${hashPrefix}`)
      : () => {};

    setRouter(created);

    return dispose;
  }, [app, hashPrefix, element]);

  return router === null ? null : <RouterProvider router={router} />;
}

function routerOf(app: AppSpec, hashPrefix: string | undefined): AnyRouter {
  const root = createRootRoute({ component: Shell });
  const first = Object.keys(app.modules)[0];

  const home = createRoute({
    getParentRoute: () => root,
    path: '/',
    component: HomePage,
    beforeLoad: () => {
      if (app.home === undefined && first !== undefined) {
        throw redirect({ to: `/${first}` } as never);
      }
    },
  });

  const list = createRoute({ getParentRoute: () => root, path: '/$module', component: ModulePage });
  // One route with and without the tab: a change of it keeps the page.
  const below = createRoute({ getParentRoute: () => root, path: '/$module/$id/{-$tab}', component: BelowModulePage });

  return createRouter({ routeTree: root.addChildren([home, list, below]), history: historyOf(hashPrefix) });
}

// The routes in the page's hash; with a prefix in memory, their links' addresses the hash they are mirrored in.
function historyOf(hashPrefix: string | undefined): RouterHistory {
  if (hashPrefix === undefined) {
    return createHashHistory();
  }

  const history = createMemoryHistory({ initialEntries: [pathFromHash(`#${hashPrefix}`) ?? '/'] });

  history.createHref = (path) => `#${hashPrefix}${path}`;

  return history;
}

// The start page's id among the frame's modules: no module's path.
const HOME = '/';

// An icon of the app's as the frame takes it.
const frameIcon = (icon: AppIcon | undefined): { icon?: IconContent } => (icon === undefined ? {} : { icon });

// The frame: the app's title, its modules, the crumbs, Back and Forward; the page below.
function Shell() {
  const { app } = useKit();
  const texts = useKitTexts();
  const router = useRouter();
  const hrefOf = useHref();
  const matches = useMatches();
  const { back, forward } = useHistoryPosition();
  const [nav, setNav] = useFrameNav(app?.title ?? '');

  if (app === undefined) {
    return null;
  }

  const params = (matches.at(-1)?.params ?? {}) as { module?: string; id?: string };
  const modules: AppFrameModule[] = Object.entries(app.modules).map(([key, module]) => ({
    id: key,
    label: module.kind === 'entity' ? texts.entity(module.entity, true) : texts.label(key),
    href: hrefOf(`/${key}`),
    ...frameIcon(module.icon),
  }));

  // The start page is the first module: the way back to it is where the others are.
  if (app.home !== undefined) {
    modules.unshift({
      id: HOME,
      label: texts.app('home') ?? texts.kit('overview'),
      href: hrefOf('/'),
      ...frameIcon(app.home.icon),
    });
  }

  const current = params.module === undefined ? undefined : modules.find((module) => module.id === params.module);
  const module = params.module === undefined ? undefined : app.modules[params.module];

  const crumbs = [
    ...(current === undefined ? [] : [{ label: current.label, href: hrefOf(`/${current.id}`) }]),
    ...(module === undefined || params.id === undefined ? [] : [{
      label: module.kind === 'entity'
        ? <RecordCrumb entity={module.entity} id={params.id} /> as ReactNode
        : texts.label(params.module ?? '', params.id),
    }]),
  ];

  const step = (path: string | undefined) => (path === undefined ? null : {});

  return (
    <AppFrame
      heading={app.title}
      modules={modules}
      active={current?.id ?? (params.module === undefined ? HOME : '')}
      nav={nav}
      {...(app.icon === undefined ? {} : { icon: <AppIconView icon={app.icon} fill /> })}
      end={<FrameNavMenu nav={nav} onChange={setNav} texts={texts} />}
      homeHref={hrefOf('/')}
      crumbs={crumbs}
      back={step(back)}
      forward={step(forward)}
      onNavigate={(href) => void router.navigate({ href })}
      onBack={() => router.history.back()}
      onForward={() => router.history.forward()}
    >
      <main className="app-kit__page">
        <Outlet />
      </main>
    </AppFrame>
  );
}

function RecordCrumb({ entity, id }: { entity: AnyEntity; id: string }) {
  const { record } = useRecord(entity, id);

  return <>{record === undefined ? '…' : recordTitle(entity, record)}</>;
}

function HomePage() {
  const { app } = useKit();
  const Home = app?.home?.component;

  return Home === undefined ? null : <Home />;
}

// A module's page: an entity's list (the kit's or the app's own), or a page of the app's own.
function ModulePage() {
  const { app } = useKit();
  const texts = useKitTexts();
  const { module: key } = useParams({ strict: false }) as { module: string };
  const module = app?.modules[key];

  if (module === undefined) {
    return <NotFound texts={texts} />;
  }

  if (module.kind === 'page') {
    const Page = module.component;

    return <Page />;
  }

  const { component: List, ...list } = module.list;

  if (List !== undefined) {
    return <List />;
  }

  return (
    <EntityList
      key={key}
      entity={module.entity}
      columns={list.columns}
      hidden={list.hidden}
      actions={module.page.actions}
      title={texts.entity(module.entity, true)}
      subtitle={texts.app(textKey(key, 'subtitle')) ?? undefined}
      name={key}
      {...(list.sort === undefined ? {} : { sort: list.sort })}
    />
  );
}

// What is below a module: a record's page with its tab, or a page below one of the app's own.
function BelowModulePage() {
  const { app } = useKit();
  const texts = useKitTexts();
  const router = useRouter();
  const params = useParams({ strict: false }) as { module: string; id: string; tab?: string };
  const { module: key, id, tab } = params;
  const module = app?.modules[key];

  if (module?.kind === 'entity') {
    return (
      <RecordPage
        key={`${key}/${id}`}
        module={module}
        id={id}
        tab={tab}
        onTab={(next) => void router.navigate({ to: pathFrom(key, id, next) } as never)}
      />
    );
  }

  const Page = tab === undefined ? module?.pages[id] : undefined;

  return Page === undefined ? <NotFound texts={texts} /> : <Page />;
}

function NotFound({ texts }: { texts: KitTexts }) {
  return <StatusView kind="not-found" heading={texts.kit('notFoundTitle')} />;
}

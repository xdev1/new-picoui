import type { AnyRouter } from '@tanstack/react-router';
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

import type { AppFrameModule } from 'picoui/react';
import { AppFrame, StatusView } from 'picoui/react';

import type { AnyEntity, AppSpec } from '../api/index.js';
import { useRecord } from '../data/queries.js';
import { EntityList } from '../list/entity-list.js';
import { recordTitle } from '../record/flows.js';
import { RecordPage } from '../record/record-page.js';
import { useKit } from '../shared/context.js';
import type { KitTexts } from '../texts/texts.js';
import { useKitTexts } from '../texts/texts.js';
import { mirrorInHash, pathFromHash } from './hash-history.js';
import { useHistoryPosition } from './history.js';
import { useHref } from './navigation.js';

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
 * a record's page (`/meetings/m1`), in picoui's app frame (the modules, the crumbs, Back and Forward). TanStack Router
 * inside, its routes made in code, untyped: the kit's links are typed by the entities.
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
  const record = createRoute({ getParentRoute: () => root, path: '/$module/$id', component: RecordRoute });

  const history = hashPrefix === undefined
    ? createHashHistory()
    : createMemoryHistory({ initialEntries: [pathFromHash(`#${hashPrefix}`) ?? '/'] });

  return createRouter({ routeTree: root.addChildren([home, list, record]), history });
}

// The frame: the app's title, its modules, the crumbs, Back and Forward; the page below.
function Shell() {
  const { app } = useKit();
  const texts = useKitTexts();
  const router = useRouter();
  const hrefOf = useHref();
  const matches = useMatches();
  const { back, forward } = useHistoryPosition();

  if (app === undefined) {
    return null;
  }

  const params = (matches.at(-1)?.params ?? {}) as { module?: string; id?: string };
  const modules: AppFrameModule[] = Object.entries(app.modules).map(([key, module]) => ({
    id: key,
    label: module.kind === 'entity' ? texts.entity(module.entity, true) : texts.label(key),
    href: hrefOf(`/${key}`),
  }));
  const current = params.module === undefined ? undefined : modules.find((module) => module.id === params.module);
  const entity = params.module === undefined ? undefined : entityOf(app, params.module);

  const crumbs = [
    ...(current === undefined ? [] : [{ label: current.label, href: hrefOf(`/${current.id}`) }]),
    ...(entity === undefined || params.id === undefined
      ? []
      : [{ label: <RecordCrumb entity={entity} id={params.id} /> as ReactNode }]),
  ];

  const step = (path: string | undefined) => (path === undefined ? null : {});

  return (
    <AppFrame
      heading={app.title}
      modules={modules}
      active={current?.id ?? ''}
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

const entityOf = (app: AppSpec, key: string) => {
  const module = app.modules[key];

  return module?.kind === 'entity' ? module.entity : undefined;
};

function HomePage() {
  const { app } = useKit();
  const Home = app?.home?.component;

  return Home === undefined ? null : <Home />;
}

// A module's page: an entity's list, or a page of the app's own.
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

  const { list } = module;

  return (
    <EntityList
      key={key}
      entity={module.entity}
      columns={list.columns}
      hidden={list.hidden}
      actions={module.page.actions}
      title={texts.entity(module.entity, true)}
      {...(list.sort === undefined ? {} : { sort: list.sort })}
    />
  );
}

function RecordRoute() {
  const { app } = useKit();
  const texts = useKitTexts();
  const { module: key, id } = useParams({ strict: false }) as { module: string; id: string };
  const module = app?.modules[key];

  return module?.kind === 'entity'
    ? <RecordPage key={`${key}/${id}`} module={module} id={id} />
    : <NotFound texts={texts} />;
}

function NotFound({ texts }: { texts: KitTexts }) {
  return <StatusView kind="not-found" heading={texts.kit('notFoundTitle')} />;
}

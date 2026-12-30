import type { AnyEntity } from 'domain-spec';

import type { AppFrameNav, MenuEntry } from 'picoui';

import type { DataState, Watch } from '../data/data-cache.js';
import { recordQuery } from '../data/queries.js';
import type { EntityListOptions } from '../list/entity-list.js';
import type { RecordPageOptions } from '../record/record-page.js';
import type { RouterState } from '../router/hash-router.js';
import type { Route } from '../router/paths.js';
import { pathFrom, routeOf } from '../router/paths.js';
import { textKey } from '../shared/utils.js';
import type { AnyRecord, ViewKit } from '../shared/view-kit.js';
import { createKept, createSwitch } from '../shared/watching.js';
import { recordTitle } from '../texts/labels.js';
import type { KitTexts } from '../texts/texts.js';
import type { AppSpecOf, EntityModuleOf } from './app-spec.js';
import { createFrameNav, frameNavMenu } from './frame-nav.js';

export type { AppFrameModel, AppFrameState, FrameCrumb, FrameModule, FramePage };
export { createAppFrame };

type FrameModule<C> = {
  readonly id: string;
  readonly label: string;
  readonly href: string;
  readonly icon?: string | C;
};

type FrameCrumb = { readonly label: string; readonly href?: string };

/** What a path leads to. With another `key` it is another page, which starts anew. */
type FramePage<C> =
  | { readonly kind: 'list'; readonly key: string; readonly list: EntityListOptions<C> }
  | { readonly kind: 'record'; readonly key: string; readonly record: RecordPageOptions<C> }
  /** A component of the app's. */
  | { readonly kind: 'own'; readonly component: object }
  | { readonly kind: 'not-found' };

/** The frame as picoui's app frame takes it, and the page in it; the same object while nothing of it changed. */
type AppFrameState<C> = {
  readonly path: string;
  /** The start page first, where the app has one. */
  readonly modules: readonly FrameModule<C>[];
  /** The current module's id; `''` for none. */
  readonly active: string;
  readonly crumbs: readonly FrameCrumb[];
  readonly nav: AppFrameNav;
  /** The menu at the end of the header: where the modules show. */
  readonly settings: { readonly label: string; readonly items: readonly MenuEntry[] };
  readonly canBack: boolean;
  readonly canForward: boolean;
  readonly page: FramePage<C>;
};

/** An app's frame; it changes by itself with the path, the title of the shown record and the user's choice. */
type AppFrameModel<C> = Watch<AppFrameState<C>> & {
  /** Another app, or a kit with other parts: with each render is fine. Tells no one: who calls it reads the state. */
  update(kit: ViewKit<C>, app: AppSpecOf<C>): void;
};

// The start page's id among the frame's modules: no module's path.
const HOME = '/';

// In place of an id: the page of a new record.
const NEW = 'new';

// In place of a title that is not loaded.
const LOADING = '…';

const nothing: Watch<DataState<unknown>> = {
  state: () => ({ data: undefined, isPending: false, error: null }),
  subscribe: () => () => {},
};

/**
 * The frame of an app, from its definition and its path: the modules, the crumbs (a record by its title), Back and
 * Forward, and the page: the start page (`/`), a module's list (`/meetings`) or page of the app's own, a record's page
 * with its tab (`/meetings/m1/agenda`) or a page below one of the app's own (`/settings/users`).
 */
function createAppFrame<C>(kit: ViewKit<C>, app: AppSpecOf<C>): AppFrameModel<C> {
  const places = createSwitch<RouterState>(kit.router);
  const shown = createSwitch<DataState<unknown>>(nothing);
  const nav = createFrameNav(app.title);
  const keepModules = createKept<readonly FrameModule<C>[]>();
  const keepPage = createKept<FramePage<C>>();
  const keepState = createKept<AppFrameState<C>>();

  let current = { kit, app };

  // Follows the record the path names, for its title.
  const followRecord = () => {
    const { kit: { cache, data }, app } = current;
    const route = routeOf(places.state().path);
    const entity = shownEntity(app, route);
    const { id } = route;

    shown.to(
      [cache, data, entity, id],
      () => (entity === undefined || id === undefined ? nothing : cache.watch(recordQuery(data, entity, id))),
    );
  };

  const update = (nextKit: ViewKit<C>, nextApp: AppSpecOf<C>) => {
    current = { kit: nextKit, app: nextApp };
    places.to([nextKit.router], () => nextKit.router);
    followRecord();
  };

  update(kit, app);

  return {
    update,
    state: () => {
      const { kit: { texts }, app } = current;
      const place = places.state();
      const { path, canBack, canForward } = place;
      const route = routeOf(path);
      const entity = shownEntity(app, route);
      const record = shown.state().data;
      const title = entity === undefined || record === undefined ? LOADING : recordTitle(entity, record as AnyRecord);
      const modules = keepModules([texts, app], () => modulesOf(texts, app));
      const page = keepPage([texts, app, path], () => pageOf(texts, app, route));

      return keepState([texts, modules, page, place, title, nav.state()], () => ({
        path,
        modules,
        active: activeOf(app, route),
        crumbs: crumbsOf(texts, app, route, modules, title),
        nav: nav.state(),
        settings: { label: texts.kit('settings'), items: [frameNavMenu(texts, nav.state(), nav.choose)] },
        canBack,
        canForward,
        page,
      }));
    },
    subscribe: (listener) => {
      const ends = [
        places.subscribe(() => {
          followRecord();
          listener();
        }),
        shown.subscribe(listener),
        nav.subscribe(listener),
      ];

      // The path may be another one since the last update.
      followRecord();

      return () => ends.forEach((end) => end());
    },
  };
}

const moduleAt = <C>(app: AppSpecOf<C>, { module }: Route) =>
  module !== undefined && Object.hasOwn(app.modules, module) ? app.modules[module] : undefined;

// The entity of the record a path names.
function shownEntity<C>(app: AppSpecOf<C>, route: Route): AnyEntity | undefined {
  const module = moduleAt(app, route);

  return module?.kind === 'entity' && route.id !== undefined && !isNew(module, route) ? module.entity : undefined;
}

const isNew = <C>(module: EntityModuleOf<C>, { id, tab }: Route) =>
  module.create !== undefined && id === NEW && tab === undefined;

function modulesOf<C>(texts: KitTexts, { home, modules }: AppSpecOf<C>): readonly FrameModule<C>[] {
  const iconOf = (icon: string | C | undefined) => (icon === undefined ? {} : { icon });

  const start = home === undefined ? [] : [{
    id: HOME,
    label: texts.app('home') ?? texts.kit('overview'),
    href: '/',
    ...iconOf(home.icon),
  }];

  const others = Object.entries(modules).map(([key, module]) => ({
    id: key,
    label: module.kind === 'entity' ? texts.entity(module.entity, true) : texts.label(key),
    href: pathFrom(key),
    ...iconOf(module.icon),
  }));

  // The start page is the first module: the way back to it is where the others are.
  return [...start, ...others];
}

function activeOf<C>(app: AppSpecOf<C>, route: Route): string {
  if (route.module === undefined) {
    return route.lost ? '' : HOME;
  }

  return moduleAt(app, route) === undefined ? '' : route.module;
}

function crumbsOf<C>(
  texts: KitTexts,
  app: AppSpecOf<C>,
  route: Route,
  modules: readonly FrameModule<C>[],
  title: string,
): readonly FrameCrumb[] {
  const module = moduleAt(app, route);
  const current = modules.find((each) => each.id === route.module);

  if (module === undefined || current === undefined) {
    return [];
  }

  const { label, href } = current;
  const { module: key = '', id } = route;

  const titleOf = () => {
    if (module.kind === 'page') {
      return texts.label(key, id ?? '');
    }

    return isNew(module, route) ? texts.kit('newRecord', { entity: texts.entity(module.entity) }) : title;
  };

  return [
    { label, href },
    ...(id === undefined ? [] : [{ label: titleOf() }]),
  ];
}

const notFound = { kind: 'not-found' } as const;

function pageOf<C>(texts: KitTexts, app: AppSpecOf<C>, route: Route): FramePage<C> {
  const { module: key, id, tab, lost } = route;
  const own = (component: object | undefined): FramePage<C> =>
    component === undefined ? notFound : { kind: 'own', component };

  if (lost) {
    return notFound;
  }

  if (key === undefined) {
    return own(app.home?.component);
  }

  const module = moduleAt(app, route);

  if (module === undefined) {
    return notFound;
  }

  if (module.kind === 'page') {
    if (id === undefined) {
      return own(module.component);
    }

    return tab === undefined && Object.hasOwn(module.pages, id) ? own(module.pages[id]) : notFound;
  }

  const { entity, page, list: { component, ...list } } = module;

  if (isNew(module, route)) {
    return own(module.create);
  }

  if (id !== undefined) {
    return { kind: 'record', key: `${key}/${id}`, record: { module: key, entity, page, id, tab } };
  }

  if (component !== undefined) {
    return own(component);
  }

  return {
    kind: 'list',
    key,
    list: {
      ...list,
      entity,
      actions: page.actions,
      title: texts.entity(entity, true),
      subtitle: texts.app(textKey(key, 'subtitle')) ?? undefined,
      name: key,
    },
  };
}

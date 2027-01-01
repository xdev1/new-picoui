import { useMatches, useMatchRoute, useRouter } from '@tanstack/react-router';
import type { ReactElement, ReactNode } from 'react';

import { AppFrame as UiFrame } from 'picoui/react';

import type { AppFrameProps, AppModule, ModuleLink, RouteCrumb } from './api/frame.js';
import { moduleOf, trimmed, useCrumbOf } from './crumbs.js';
import { useHistoryPosition } from './history.js';

export { AppFrame };

// Every link among the modules, also those in folders.
const linksOf = (modules: readonly AppModule[]): ModuleLink[] =>
  modules.flatMap((module) => ('children' in module ? module.children : [module]));

// A page's name as text, for the tooltips of Back and Forward: a crumb that is a component (a name that is loaded)
// has none.
const textOf = (node: ReactNode) => (typeof node === 'string' ? node : undefined);

/**
 * The header of a micro-app: the package's app frame, fed from the router (the modules' hrefs, the active module, the
 * crumbs of the current route's matches, Back and Forward), which also answers its events (`onNavigate`, `onBack`,
 * `onForward`).
 */
function AppFrame(
  { children, icon, title, nav = 'tabs', modules, actions, crumbs, switcher = [], activeSwitcherItem = '', onClose }:
    AppFrameProps,
): ReactElement {
  const router = useRouter();
  const matchRoute = useMatchRoute();
  const matches = useMatches();
  const { back, forward } = useHistoryPosition();
  const links = linksOf(modules);
  const crumbOf = useCrumbOf(links);
  const hrefOf = (to: string) => router.buildLocation({ to } as never).href;
  const active = links.find((module) => matchRoute({ to: module.to, fuzzy: module.exact !== true } as never) !== false);
  const linkOf = (module: ModuleLink) => ({
    id: module.to,
    label: module.label,
    href: hrefOf(module.to),
    icon: module.icon,
  });

  // The crumbs: the current module (unless a route has a crumb for its path), then one per route with one; or the
  // app's own (`crumbs`).
  const fromRoutes = matches.flatMap((match) => {
    const crumb = (match.staticData as { crumb?: RouteCrumb }).crumb;

    return crumb === undefined ? [] : [{ to: trimmed(match.pathname), label: crumb(match.params) }];
  });
  const module = moduleOf(links, matches.at(-1)?.pathname ?? '/');
  const withModule = module === undefined || fromRoutes.some((crumb) => crumb.to === module.to)
    ? fromRoutes
    : [{ to: module.to, label: module.label }, ...fromRoutes];
  const shown = crumbs ?? withModule;
  const stepOf = (path: string | undefined) => (path === undefined ? null : { page: textOf(crumbOf(path)) });

  // A switcher's entry leads outside the router: the browser follows it.
  const onNavigate = (href: string) => {
    if (switcher.some((link) => link.href === href)) {
      location.assign(href);
    } else {
      void router.navigate({ href });
    }
  };

  return (
    <UiFrame
      heading={title}
      nav={nav}
      icon={icon}
      endContent={actions}
      switcher={switcher}
      activeSwitcherItem={activeSwitcherItem}
      modules={modules.map((module, index) =>
        'children' in module
          ? { id: `folder-${index}`, label: module.label, icon: module.icon, children: module.children.map(linkOf) }
          : linkOf(module)
      )}
      active={active?.to ?? ''}
      homeHref={hrefOf('/')}
      crumbs={shown.map((crumb) => ({ label: crumb.label, href: hrefOf(crumb.to) }))}
      back={stepOf(back)}
      forward={stepOf(forward)}
      onNavigate={onNavigate}
      onBack={() => router.history.back()}
      onForward={() => router.history.forward()}
      closable={onClose !== undefined}
      onClose={onClose}
    >
      {children}
    </UiFrame>
  );
}

import type { ReactNode } from 'react';

import type { AppFrameLink, AppFrameNav } from 'picoui/react';

export type { AppFrameProps, AppModule, CrumbItem, ModuleFolder, ModuleLink, RouteCrumb };

/**
 * A module's page; `exact`: current only on its own path (the start page), not below it. Its icon a CSS image (drawn
 * as a mask).
 */
type ModuleLink = { to: string; label: string; icon?: string; exact?: boolean };

/** A folder of modules (a tab with a menu): it has no page of its own. */
type ModuleFolder = { label: string; icon?: string; children: readonly ModuleLink[] };

/** An entry of the app's modules: a page, or a folder of pages. */
type AppModule = ModuleLink | ModuleFolder;

/** The props of `AppFrame`. */
type AppFrameProps = {
  /** The app's content (e.g. its `<main>` with the router's `Outlet`): below the header, filling the rest. */
  children?: ReactNode;
  /** The app's icon, before its title. */
  icon: ReactNode;
  title: string;
  /** Where the modules are: tabs (the default), a column at the start, or by the frame's width (`auto`). */
  nav?: AppFrameNav;
  /** The app's modules; the start page's first, with `exact: true`. */
  modules: readonly AppModule[];
  /** The app's own buttons at the end of the header's line, e.g. a user menu. */
  actions?: ReactNode;
  /** The app's own breadcrumb, in place of the routes' crumbs. */
  crumbs?: readonly CrumbItem[];
  /** The title as a switcher: its entries lead outside the app's router (the browser follows them). */
  switcher?: readonly AppFrameLink[];
  /** The switcher's entry of this app. */
  activeSwitcherItem?: string;
  /** Closes the app where it is shown (a task of a cockpit): with it the header has a close button. */
  onClose?: () => void;
};

/** A crumb of the breadcrumb: where it leads, and its label. */
type CrumbItem = { to: string; label: ReactNode };

/** A route's crumb (`staticData: { crumb }`): its label from the route's params. */
type RouteCrumb = (params: Readonly<Record<string, string>>) => ReactNode;

declare module '@tanstack/react-router' {
  interface StaticDataRouteOption {
    crumb?: RouteCrumb;
  }
}

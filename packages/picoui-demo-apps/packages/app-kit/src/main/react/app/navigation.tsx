import { useRouter } from '@tanstack/react-router';
import type { ComponentType, ReactElement, ReactNode } from 'react';
import { useCallback } from 'react';

import { Link } from 'picoui/react';

import type { AnyEntity } from '../../api/index.js';
import { isEntity } from '../../shared/utils.js';
import type { AppSpec } from '../api/index.js';
import { useKit } from '../shared/context.js';
import { moduleOf } from '../shared/views.js';

export type { RecordLinkProps };
export { pathFrom, pathOf, RecordLink, useHref, useNavigateTo };

/** Where a link leads: an entity's list or records, or a page of the app's own, by its component. */
type LinkTarget = AnyEntity | ComponentType;

/**
 * The path of an entity's list, of a record's page or of one of its tabs, or of a page of the app's own; `undefined`
 * for an entity without a module and a component that is no page.
 */
function pathOf(app: AppSpec | undefined, to: LinkTarget, id?: string, tab?: string): string | undefined {
  if (!isEntity(to)) {
    return pagePathOf(app, to);
  }

  const module = moduleOf(app, to);

  return module === undefined ? undefined : pathFrom(module[0], id, id === undefined ? undefined : tab);
}

/** A path of the app's, by its parts: the module, the record, its tab. */
const pathFrom = (...parts: readonly (string | undefined)[]) =>
  `/${parts.filter((part) => part !== undefined).map(encodeURIComponent).join('/')}`;

function pagePathOf(app: AppSpec | undefined, component: ComponentType): string | undefined {
  if (app?.home?.component === component) {
    return '/';
  }

  for (const [key, module] of Object.entries(app?.modules ?? {})) {
    if (module.kind === 'page') {
      const below = Object.entries(module.pages).find(([, each]) => each === component);

      if (module.component === component || below !== undefined) {
        return pathFrom(key, below?.[0]);
      }
    }
  }

  return undefined;
}

/** A path of the app's as its router takes it (`navigate({ href })`): the frame's hrefs. */
function useHref(): (path: string) => string {
  const router = useRouter();

  return useCallback((path: string) => router.buildLocation({ to: path } as never).href, [router]);
}

/**
 * Goes to an entity's list, a record's page or one of its tabs (`navigateTo(meeting, id, 'agenda')`), or to a page
 * of the app's own (`navigateTo(SettingsPage)`).
 */
function useNavigateTo(): (to: LinkTarget, id?: string, tab?: string) => void {
  const router = useRouter();
  const { app } = useKit();

  return useCallback(
    (to: LinkTarget, id?: string, tab?: string) => {
      const path = pathOf(app, to, id, tab);

      if (path !== undefined) {
        void router.navigate({ to: path } as never);
      }
    },
    [router, app],
  );
}

type RecordLinkProps = {
  /** The entity, or a page of the app's own by its component. */
  to: LinkTarget;
  /** The record; without it, the entity's list. */
  id?: string;
  /** The key of a tab of the record's page. */
  tab?: string;
  children?: ReactNode;
};

/**
 * A link to a record's page (or an entity's list, or a page of the app's own), picoui's: a plain click goes there in
 * the app, any other (a modifier, the middle button) is the browser's. Without a module of the entity, only its
 * content.
 */
function RecordLink({ to, id, tab, children }: RecordLinkProps): ReactElement {
  const { app } = useKit();
  const router = useRouter();
  const path = pathOf(app, to, id, tab);

  if (path === undefined) {
    return <>{children}</>;
  }

  return (
    <Link
      href={router.history.createHref(router.buildLocation({ to: path } as never).href)}
      onNavigate={() => void router.navigate({ to: path } as never)}
    >
      {children}
    </Link>
  );
}

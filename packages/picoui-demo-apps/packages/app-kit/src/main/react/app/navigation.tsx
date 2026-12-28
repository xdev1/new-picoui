import type { ComponentType, ReactElement, ReactNode } from 'react';
import { useCallback } from 'react';

import { Link } from 'picoui/react';

import type { AnyEntity } from '../../api/index.js';
import { pathOf } from '../../app/modules.js';
import { useKit } from '../shared/context.js';
import { useRouter } from './use-router.js';

export type { RecordLinkProps };
export { RecordLink, useNavigateTo };

/** Where a link leads: an entity's list or records, or a page of the app's own, by its component. */
type LinkTarget = AnyEntity | ComponentType;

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
        router.navigate(path);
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
      href={router.hrefOf(path)}
      onNavigate={() => router.navigate(path)}
    >
      {children}
    </Link>
  );
}

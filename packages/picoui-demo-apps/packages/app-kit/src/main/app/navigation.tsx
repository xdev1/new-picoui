import { useRouter } from '@tanstack/react-router';
import type { ReactElement, ReactNode } from 'react';
import { useCallback } from 'react';

import { Link } from 'picoui/react';

import type { AnyEntity, AppSpec, EntityModuleSpec } from '../api/index.js';
import { useKit } from '../shared/context.js';

export type { RecordLinkProps };
export { moduleOf, pathOf, RecordLink, useHref, useNavigateTo };

/** The module of an entity: the first that lists it. */
function moduleOf(app: AppSpec | undefined, entity: AnyEntity): [string, EntityModuleSpec] | undefined {
  return Object.entries(app?.modules ?? {}).find(
    (entry): entry is [string, EntityModuleSpec] => entry[1].kind === 'entity' && entry[1].entity === entity,
  );
}

/** The path of an entity's list, or of a record's page; `undefined` for an entity without a module. */
function pathOf(app: AppSpec | undefined, entity: AnyEntity, id?: string): string | undefined {
  const module = moduleOf(app, entity);

  if (module === undefined) {
    return undefined;
  }

  return id === undefined ? `/${module[0]}` : `/${module[0]}/${encodeURIComponent(id)}`;
}

/** The href of a path of the app's (the hash, with the app's prefix). */
function useHref(): (path: string) => string {
  const router = useRouter();

  return useCallback((path: string) => router.buildLocation({ to: path } as never).href, [router]);
}

/** Goes to an entity's list, or a record's page: `navigateTo(meeting, id)`. */
function useNavigateTo(): (entity: AnyEntity, id?: string) => void {
  const router = useRouter();
  const { app } = useKit();

  return useCallback(
    (entity: AnyEntity, id?: string) => {
      const path = pathOf(app, entity, id);

      if (path !== undefined) {
        void router.navigate({ to: path } as never);
      }
    },
    [router, app],
  );
}

type RecordLinkProps = {
  /** The entity. */
  to: AnyEntity;
  /** The record; without it, the entity's list. */
  id?: string;
  children?: ReactNode;
};

/**
 * A link to a record's page (or an entity's list), picoui's: a plain click goes there in the app, any other (a
 * modifier, the middle button) is the browser's. Without a module of the entity, only its content.
 */
function RecordLink({ to, id, children }: RecordLinkProps): ReactElement {
  const { app } = useKit();
  const router = useRouter();
  const path = pathOf(app, to, id);

  if (path === undefined) {
    return <>{children}</>;
  }

  return (
    <Link
      href={router.buildLocation({ to: path } as never).href}
      onNavigate={() => void router.navigate({ to: path } as never)}
    >
      {children}
    </Link>
  );
}

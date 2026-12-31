import type { ReactElement, ReactNode } from 'react';
import { useContext, useEffect, useMemo, useState, useSyncExternalStore } from 'react';

import { Link } from 'picoui/react';

import type { HashRouter } from '../router/hash-router.js';
import { createHashRouter } from '../router/hash-router.js';
import { partsOf } from '../router/paths.js';
import { RouterContext } from './router-context.js';

export type { PathLinkProps, Router, RouterRootProps };
export { PathLink, RouterRoot, useRouter };

/** Where the app is, and the ways to elsewhere. */
type Router = {
  /** The path (`/meetings/m1`). */
  readonly path: string;
  /** Its parts: `['meetings', 'm1']`; `[]` for `/`. */
  readonly parts: readonly string[];
  /** Whether there is a page to go back or forward to. */
  readonly canBack: boolean;
  readonly canForward: boolean;
  /** Opens a path; asks before, where a form has changes. */
  navigate(path: string): void;
  back(): void;
  forward(): void;
};

type RouterRootProps = {
  /** The start of the app's paths in the page's hash (`board-manager`: `#board-manager/meetings`); without it `#/meetings`. */
  prefix?: string;
  /** The app's element, for an app that is one of several on a page: hidden, it leaves the hash alone. */
  element?: HTMLElement;
  children?: ReactNode;
};

/**
 * The app's path, kept in the page's hash. Like the `DataRoot`, it belongs around picoui's `AppRoot`. Which page a path
 * shows is the app's: it reads the path by `useRouter()`.
 */
function RouterRoot({ prefix, element, children }: RouterRootProps): ReactElement | null {
  const [router, setRouter] = useState<HashRouter>();

  useEffect(() => {
    const created = createHashRouter({ prefix, element });

    setRouter(created);

    return () => {
      created.destroy();
      setRouter(undefined);
    };
  }, [prefix, element]);

  return router === undefined ? null : <RouterContext value={router}>{children}</RouterContext>;
}

type PathLinkProps = {
  /** The path it leads to: `/meetings/m1`. */
  to: string;
  children?: ReactNode;
};

/** A link to a path of the app's: a plain click goes there in the app, any other is the browser's (a new tab). */
function PathLink({ to, children }: PathLinkProps): ReactElement {
  const router = useHashRouter();

  return <Link href={router.hrefOf(to)} onNavigate={() => router.navigate(to)}>{children}</Link>;
}

/** The app's path and how to leave it; renders again with each change of it. */
function useRouter(): Router {
  const router = useHashRouter();
  const state = useSyncExternalStore(router.subscribe, router.state);

  return useMemo(() => ({
    ...state,
    parts: partsOf(state.path),
    navigate: (path) => router.navigate(path),
    back: router.back,
    forward: router.forward,
  }), [router, state]);
}

function useHashRouter(): HashRouter {
  const router = useContext(RouterContext);

  if (router === undefined) {
    throw new Error('app-kit: no path; there is no RouterRoot around.');
  }

  return router;
}

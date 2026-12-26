import type { AppRoute } from './apps.js';
import { pathOf, urlOf } from './base.js';

export { appRouteOf, linkRouteOf, onPathChange, openPath };

/** The page's own event for a URL the shell or an app set: the browser tells only its own steps (`popstate`). */
const PATH_CHANGE = 'desk-path-change';

/** Shows another of the shell's paths (`acme/notes/trash`): a new entry of the history, or in the current one's place. */
function openPath(path: string, replace = false): void {
  if (replace) {
    history.replaceState(null, '', urlOf(path));
  } else {
    history.pushState(null, '', urlOf(path));
  }

  dispatchEvent(new Event(PATH_CHANGE));
}

/** Calls a listener after each change of the page's path, whoever made it; returns the function that ends it. */
function onPathChange(listener: () => void): () => void {
  addEventListener('popstate', listener);
  addEventListener(PATH_CHANGE, listener);

  return () => {
    removeEventListener('popstate', listener);
    removeEventListener(PATH_CHANGE, listener);
  };
}

/**
 * An app's route: the part of the page's path below the app's own (`base`: `acme/notes`), which only the app
 * reads. While another path shows (the app stays open beside another one), it keeps the place it had.
 */
function appRouteOf(base: string): { route: AppRoute; end: () => void } {
  const listeners = new Set<() => void>();

  /** The app's part of the page's path; `null` while the page shows something else. */
  const shown = () => {
    const path = pathOf();

    return path === base ? '' : path.startsWith(`${base}/`) ? path.slice(base.length + 1) : null;
  };

  let path = shown() ?? '';
  // The app went elsewhere while another path showed: the URL has to follow when the app shows again.
  let moved = false;

  const end = onPathChange(() => {
    const now = shown();

    if (now === null) {
      return;
    }

    if (moved) {
      moved = false;

      // In the place of the path the shell kept for the app.
      if (now !== path) {
        openPath(urlPathOf(path), true);
      }
    } else if (now !== path) {
      path = now;

      for (const listener of [...listeners]) {
        listener();
      }
    }
  });

  const urlPathOf = (to: string) => (to === '' ? base : `${base}/${to}`);

  const route: AppRoute = {
    get path() {
      return path;
    },
    navigate(to, { replace = false } = {}) {
      const next = to.replace(/^\/+|\/+$/g, '');

      if (next === path) {
        return;
      }

      // An app that is not shown (it stays open beside another one) does not take the page's URL.
      if (shown() === null) {
        path = next;
        moved = true;
      } else {
        openPath(urlPathOf(next), replace);
      }
    },
    onChange(listener) {
      listeners.add(listener);

      return () => listeners.delete(listener);
    },
  };

  return { route, end };
}

/** The route of an app that is not shown itself (its card on the start page): its `navigate()` opens the app there. */
function linkRouteOf(base: string): AppRoute {
  return {
    path: '',
    navigate: (to) => openPath([base, to.replace(/^\/+|\/+$/g, '')].filter((part) => part !== '').join('/')),
    onChange: () => () => {},
  };
}

import type { RouterHistory } from '@tanstack/react-router';

export { mirrorInHash, pathFromHash };

/** The app's path in the hash after a prefix (`#sales/orders`), or none for a hash with another start. */
function pathFromHash(prefix: string): string | undefined {
  const { hash } = location;

  return hash === prefix ? '/' : hash.startsWith(`${prefix}/`) ? hash.slice(prefix.length) : undefined;
}

/**
 * Writes a router's path into the hash after a prefix, and opens the one the browser's Back and Forward lead to.
 * Returns the function that ends it.
 */
function mirrorInHash(routerHistory: RouterHistory, prefix: string): () => void {
  const write = (push: boolean) => {
    const { href } = routerHistory.location;

    if (pathFromHash(prefix) === href) {
      return;
    }

    const url = `${location.pathname}${location.search}${prefix}${href === '/' ? '' : href}`;

    if (push) {
      history.pushState(null, '', url);
    } else {
      history.replaceState(null, '', url);
    }
  };

  const unsubscribe = routerHistory.subscribe(({ action }) => write(action.type === 'PUSH'));

  const open = () => {
    const path = pathFromHash(prefix);

    if (path !== undefined && path !== routerHistory.location.href) {
      routerHistory.push(path);
    }
  };

  write(false);
  window.addEventListener('popstate', open);

  return () => {
    unsubscribe();
    window.removeEventListener('popstate', open);
  };
}

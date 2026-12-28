import { createContext, useContext } from 'react';

import type { HashRouter } from '../../router/hash-router.js';

export { RouterContext, useRouter };

/** The router of the `AppRouter` around. */
const RouterContext = /* @__PURE__ */ createContext<HashRouter | undefined>(undefined);

function useRouter(): HashRouter {
  const router = useContext(RouterContext);

  if (router === undefined) {
    throw new Error('app-kit: a link or a navigation outside the AppRouter.');
  }

  return router;
}

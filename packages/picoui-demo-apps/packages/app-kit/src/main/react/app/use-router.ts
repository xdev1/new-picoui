import { createContext, useContext } from 'react';

import type { HashRouter } from '../../router/hash-router.js';

export { RouterContext, SetRouterContext, useRouter };

/** The app's router, around its dialogs too: the `AppRoot` has it from its `AppRouter`. */
const RouterContext = /* @__PURE__ */ createContext<HashRouter | undefined>(undefined);

/** How the `AppRouter` gives its router to the `AppRoot`. */
const SetRouterContext = /* @__PURE__ */ createContext<(router: HashRouter | undefined) => void>(() => {});

function useRouter(): HashRouter {
  const router = useContext(RouterContext);

  if (router === undefined) {
    throw new Error('app-kit: a link or a navigation without an AppRouter in the AppRoot.');
  }

  return router;
}

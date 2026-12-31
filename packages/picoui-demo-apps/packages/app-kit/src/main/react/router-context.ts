import { createContext } from 'react';

import type { HashRouter } from '../router/hash-router.js';

export { RouterContext };

/** The app's router, from its `RouterRoot`. */
const RouterContext = /* @__PURE__ */ createContext<HashRouter | undefined>(undefined);

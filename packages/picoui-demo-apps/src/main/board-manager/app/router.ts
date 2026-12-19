import { createMemoryHistory, createRouter } from '@tanstack/react-router';

import { mirrorInHash, pathFromHash } from '../../kit/index.js';
import { routeTree } from './route-tree.js';

export { createAppRouter };

// The routes are files (`routes/`, TanStack Router's file-based routing); the tree is generated from them
// (`route-tree.ts`, checked in: by `npm run routes`, also before the typecheck).
const createBoardManagerRouter = (path: string) =>
  createRouter({ routeTree, history: createMemoryHistory({ initialEntries: [path] }) });

// The routes live in memory, and can be mirrored in the URL hash after a prefix: `#board-manager/boards/b1/meetings/m12`.
// So a reload (or a shared link) opens the same page, and the browser's Back and Forward step through them. A hash with
// another start is left alone (the explorer's other pages). Without an element and a prefix, only the memory router.
function createAppRouter(element?: HTMLElement, hashPrefix?: string) {
  if (element === undefined || hashPrefix === undefined) {
    return { router: createBoardManagerRouter('/'), dispose: () => {} };
  }

  const prefix = `#${hashPrefix}`;
  const router = createBoardManagerRouter(pathFromHash(prefix) ?? '/');

  return { router, dispose: mirrorInHash(router, element, prefix) };
}

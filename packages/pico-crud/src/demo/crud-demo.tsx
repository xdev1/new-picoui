import { QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query';
import type { RouterHistory } from '@tanstack/react-router';
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  RouterProvider,
  redirect,
  useRouter,
  useRouterState,
} from '@tanstack/react-router';
import type { ReactNode } from 'react';
import { StrictMode } from 'react';
import type { Root } from 'react-dom/client';
import { createRoot } from 'react-dom/client';

import { AppFrame, AppRoot, MenuButton } from 'picoui/react';

import type { AnyResource } from '../main/index.js';
import { crudRoutes } from '../main/index.js';
import { logoutIcon, salesIcon, settingsIcon, userIcon } from './icons.js';
import { mirrorInHash, pathFromHash } from './mirror-hash.js';
import { customers, orders } from './resources.js';

export { CrudDemo };

const resources: readonly AnyResource[] = [customers, orders];

const modules = resources.map(({ name, label, icon }) => ({
  id: `/${name}`,
  label,
  href: `/${name}`,
  ...(icon === undefined ? {} : { icon }),
}));

// The hash's start of the app's routes (`#crud-demo/orders`): the explorer's id of this page.
const HASH_PREFIX = '#crud-demo';

// The app's icon, a CSS image, drawn in the color of its place.
const appIcon = (
  <span
    aria-hidden
    style={{
      display: 'block',
      width: '1.25em',
      height: '1.25em',
      background: 'currentColor',
      mask: `${salesIcon} center / contain no-repeat`,
    }}
  />
);

// The user's menu, at the end of the header's line; its entries only show what would be there.
const userItems = [
  { label: 'Profile', icon: userIcon },
  { label: 'Settings', icon: settingsIcon },
  { label: 'Log out', icon: logoutIcon },
];

// The title of the record a path names, for the breadcrumb.
function useRecordTitle(resource: AnyResource | undefined, id: string | undefined): string {
  const { data } = useQuery({
    queryKey: ['crud-demo', 'title', resource?.name, id],
    queryFn: async ({ signal }) => {
      const record = await resource!.data.get?.(id!, signal);

      return record === undefined ? '' : resource!.title(record);
    },
    enabled: resource !== undefined && id !== undefined,
  });

  return data ?? '';
}

// The app's own frame around pico-crud's routes: the app frame, without a cockpit.
function Frame(): ReactNode {
  const router = useRouter();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const [, first = '', id] = pathname.split('/');
  const resource = resources.find(({ name }) => name === first);
  const recordTitle = useRecordTitle(resource, id === undefined ? undefined : decodeURIComponent(id));

  const crumbs = resource === undefined
    ? []
    : id === undefined
    ? [{ label: resource.label }]
    : [{ label: resource.label, href: `/${resource.name}` }, { label: recordTitle || '…' }];

  return (
    <AppFrame
      nav="auto"
      heading="Sales"
      subheading="CRM demo"
      icon={appIcon}
      modules={modules}
      active={`/${first}`}
      crumbs={crumbs}
      onNavigate={(href) => router.history.push(href)}
      endContent={<MenuButton variant="subtle" placement="bottom-end" items={userItems}>Jane Doe</MenuButton>}
    >
      {/* A list is as high as the frame, and only its table's rows scroll; any other page scrolls as a whole. */}
      <div style={{ overflow: 'auto', overscrollBehavior: 'none', ...(id === undefined ? { height: '100%' } : {}) }}>
        <Outlet />
      </div>
    </AppFrame>
  );
}

function salesRouter(history: RouterHistory) {
  const root = createRootRoute({ component: Frame });

  // "Home" leads to the customers.
  const home = createRoute({
    getParentRoute: () => root,
    path: '/',
    beforeLoad: () => {
      throw redirect({ to: `/${customers.name}` as never, replace: true });
    },
  });

  return createRouter({ routeTree: root.addChildren([...crudRoutes(root, resources), home]), history });
}

/**
 * The demo app with an app frame of its own as a light DOM custom element, as high as its container. The look is the
 * page's (its provider's theme). Not registered.
 */
class CrudDemo extends HTMLElement {
  #root: Root | undefined;
  #stopMirror: (() => void) | undefined;

  connectedCallback(): void {
    const history = createMemoryHistory({ initialEntries: [pathFromHash(HASH_PREFIX) ?? '/'] });
    const router = salesRouter(history);
    const client = new QueryClient();

    this.style.display = 'block';
    this.style.height = '100%';
    this.#stopMirror = mirrorInHash(history, HASH_PREFIX);
    this.#root = createRoot(this);
    this.#root.render(
      <StrictMode>
        <QueryClientProvider client={client}>
          <AppRoot>
            <RouterProvider router={router} />
          </AppRoot>
        </QueryClientProvider>
      </StrictMode>,
    );
  }

  disconnectedCallback(): void {
    this.#stopMirror?.();
    this.#root?.unmount();
    this.#root = undefined;
    this.#stopMirror = undefined;
  }
}

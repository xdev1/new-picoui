import type { AnyRoute } from '@tanstack/react-router';
import { createRoute, useParams, useRouter, useSearch } from '@tanstack/react-router';
import type { ReactNode } from 'react';
import { useRef, useState } from 'react';

import { PageHeader } from 'picoui/react';

import type { AnyResource, RecordId } from '../api.js';
import type { Search } from '../core/list-state.js';
import { sameSearch } from '../core/list-state.js';
import type { Open } from './context.js';
import { RecordPage } from './record-page.js';
import { ResourceTable } from './table.js';
import { pathOf } from './values.js';

export { crudRoutes };

function relatedOf(resource: AnyResource, resources: readonly AnyResource[]): readonly AnyResource[] {
  return resource.related.map((name) => {
    const found = resources.find((each) => each.name === name);

    if (found === undefined) {
      throw new Error(`pico-crud: "${resource.name}" names the related resource "${name}", which has no routes.`);
    }

    return found;
  });
}

function useOpen(): Open {
  const router = useRouter();

  return (resource: AnyResource, id: RecordId) => router.history.push(pathOf(resource, id));
}

function ListPage({ resource }: { resource: AnyResource }): ReactNode {
  const router = useRouter();
  const open = useOpen();
  const search = useSearch({ strict: false }) as Search;

  // The table writes the address; one that changes otherwise (the menu, Back) starts the table anew.
  const written = useRef(search);
  const seen = useRef(search);
  const [table, setTable] = useState({ key: 0, start: search });

  if (!sameSearch(seen.current, search)) {
    seen.current = search;

    if (!sameSearch(written.current, search)) {
      written.current = search;
      setTable(({ key }) => ({ key: key + 1, start: search }));
    }
  }

  const write = (next: Search) => {
    if (!sameSearch(written.current, next)) {
      written.current = next;
      void router.navigate({ to: pathOf(resource), search: next as never, replace: true });
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1em', height: '100%' }}>
      <PageHeader heading={resource.label} subheading={resource.subtitle ?? ''} />
      {/* A grid of one row, which may be lower than the table's rows are: the table is as high as it. */}
      <div style={{ display: 'grid', flex: '1 1 0', minHeight: 0, gridTemplate: 'minmax(0, 1fr) / minmax(0, 1fr)' }}>
        <ResourceTable
          key={`${resource.name}:${table.key}`}
          resource={resource}
          open={open}
          start={table.start}
          onSearch={write}
        />
      </div>
    </div>
  );
}

type RecordRouteProps = { resource: AnyResource; resources: readonly AnyResource[] };

function RecordRoute({ resource, resources }: RecordRouteProps): ReactNode {
  const router = useRouter();
  const open = useOpen();
  const { id = '' } = useParams({ strict: false }) as { id?: string };

  return (
    <RecordPage
      key={`${resource.name}/${id}`}
      resource={resource}
      related={relatedOf(resource, resources)}
      id={id}
      open={open}
      onRemoved={() => router.history.push(pathOf(resource))}
      // Back to where the record was opened from, else to its list (the address was opened directly).
      onClose={() => router.history.canGoBack() ? router.history.back() : router.history.push(pathOf(resource))}
    />
  );
}

/**
 * The routes of the resources' lists and records, for an app with a frame of its own:
 * `rootRoute.addChildren(crudRoutes(rootRoute, [customers, orders]))`. Their pages need an `AppRoot` and a
 * `QueryClientProvider` around the router.
 */
function crudRoutes(parent: AnyRoute, resources: readonly AnyResource[]): AnyRoute[] {
  return resources.flatMap((resource) => [
    createRoute({
      getParentRoute: () => parent,
      path: `/${resource.name}`,
      validateSearch: (search: Record<string, unknown>) => search,
      component: () => <ListPage resource={resource} />,
    }),
    createRoute({
      getParentRoute: () => parent,
      path: `/${resource.name}/$id`,
      component: () => <RecordRoute resource={resource} resources={resources} />,
    }),
  ]);
}

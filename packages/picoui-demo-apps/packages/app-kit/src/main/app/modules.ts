import type { AnyEntity } from '../api/index.js';
import { pathFrom } from '../router/paths.js';
import { isEntity } from '../shared/utils.js';
import type { AppSpecOf } from './app-spec.js';

export { moduleOf, pathOf };

type AnyModule = { readonly kind: string };

type EntityModule<M> = Extract<M, { readonly kind: 'entity' }>;

/** The module of an entity, with its key: the first that lists it. */
function moduleOf<M extends AnyModule>(
  app: { readonly modules: Readonly<Record<string, M>> } | undefined,
  entity: AnyEntity,
): [string, EntityModule<M>] | undefined {
  return Object.entries(app?.modules ?? {}).find(
    (entry): entry is [string, EntityModule<M>] =>
      entry[1].kind === 'entity' && 'entity' in entry[1] && entry[1].entity === entity,
  );
}

/**
 * The path of an entity's list, of a record's page or of one of its tabs, or of a page of the app's own by its
 * component; `undefined` for an entity without a module and a component that is no page.
 */
function pathOf<C>(app: AppSpecOf<C> | undefined, to: object, id?: string, tab?: string): string | undefined {
  if (!isEntity(to)) {
    return pagePathOf(app, to);
  }

  const module = moduleOf(app, to);

  return module === undefined ? undefined : pathFrom(module[0], id, id === undefined ? undefined : tab);
}

function pagePathOf<C>(app: AppSpecOf<C> | undefined, component: object): string | undefined {
  if (app?.home?.component === component) {
    return '/';
  }

  for (const [key, module] of Object.entries(app?.modules ?? {})) {
    if (module.kind === 'page') {
      const below = Object.entries(module.pages).find(([, each]) => each === component);

      if (module.component === component || below !== undefined) {
        return pathFrom(key, below?.[0]);
      }
    }
  }

  return undefined;
}

import type { ComponentType } from 'react';

import type {
  AnyEntity,
  AnyModule,
  AppSpec,
  AppTexts,
  BaseRecord,
  EntityModuleSpec,
  EntityModuleView,
  ListTabSpec,
  PageModuleSpec,
  SortDirection,
  WhereOf,
} from '../api/index.js';
import { entitiesOf } from '../shared/model.js';

export { defineApp, entityModule, listOf, page };

/** How a module shows an entity: its list's columns and sort, its form, its record page's fields, actions and tabs. */
function entityModule<E extends AnyEntity>(entity: E, view: EntityModuleView<E>): EntityModuleSpec {
  const { list, page = {} } = view;
  const sort = typeof list.sort === 'string'
    ? { field: list.sort, direction: 'asc' as const }
    : Object.entries(list.sort ?? {}).map(([field, direction]) => ({
      field,
      direction: direction as SortDirection,
    }))[0];

  const form = view.form
    ?? Object.entries(entity.fields).flatMap(([key, field]) => (field.computed || field.readOnly ? [] : [key]));

  return Object.freeze({
    kind: 'entity',
    entity,
    list: {
      columns: list.columns,
      hidden: list.hidden ?? [],
      ...(sort === undefined ? {} : { sort }),
    },
    form,
    page: {
      actions: page.actions ?? [],
      tabs: (page.tabs ?? {}) as EntityModuleSpec['page']['tabs'],
      ...(page.fields === undefined ? {} : { fields: page.fields }),
    },
  });
}

/** A record page's tab that lists the records of another entity, found by a query of the record. */
function listOf<E extends AnyEntity>(entity: E, where: (record: BaseRecord) => WhereOf<E>): ListTabSpec {
  return Object.freeze({ kind: 'list', entity, where });
}

/** A page of the app's own. */
function page(component: ComponentType): PageModuleSpec {
  return Object.freeze({ kind: 'page', component });
}

type AppOptions = {
  /** The app's name, in its header. */
  readonly title: string;
  /** The start page; without it, the first module. */
  readonly home?: PageModuleSpec;
  /** The modules by their path (`meetings`: `#/meetings`), in the order of the header. */
  readonly modules: Readonly<Record<string, AnyModule>>;
  /** The app's English texts (see `AppTexts`). */
  readonly texts?: AppTexts;
};

/**
 * The app: its modules, from which the routes, the header and the pages follow. Checks the definitions: a relation to
 * an entity, a count by a field that points back, a title field that exists.
 */
function defineApp(options: AppOptions): AppSpec {
  const app: AppSpec = Object.freeze({
    kind: 'app',
    title: options.title,
    modules: options.modules,
    texts: options.texts ?? {},
    ...(options.home === undefined ? {} : { home: options.home }),
  });

  for (const entity of entitiesOf(app)) {
    check(entity);
  }

  return app;
}

function check(entity: AnyEntity): void {
  const fail = (text: string) => {
    throw new Error(`The entity "${entity.name}": ${text}`);
  };

  if (entity.link === undefined && !(entity.title in entity.fields)) {
    fail(`its title "${entity.title}" is no field.`);
  }

  for (const [key, field] of Object.entries(entity.fields)) {
    if (field.kind === 'count') {
      const other = field.target?.();

      if (other === undefined || field.via === undefined || other.fields[field.via]?.kind !== 'belongsTo') {
        fail(`the count "${key}" names no relation of the other entity ("${field.via}").`);
      }
    }
  }
}

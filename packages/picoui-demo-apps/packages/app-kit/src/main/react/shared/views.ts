import type { AnyEntity } from '../../api/index.js';
import { fieldAt, fieldPaths } from '../../shared/model.js';
import type { AppSpec, EntityModuleSpec, FieldViewSpec, ListSpec } from '../api/index.js';

export { listOfEntity, moduleOf, OVERVIEW, pathOfView };

/** The key of a record page's first tab: its path is the record's own. */
const OVERVIEW = 'overview';

/** The module of an entity: the first that lists it. */
function moduleOf(app: AppSpec | undefined, entity: AnyEntity): [string, EntityModuleSpec] | undefined {
  return Object.entries(app?.modules ?? {}).find(
    (entry): entry is [string, EntityModuleSpec] => entry[1].kind === 'entity' && entry[1].entity === entity,
  );
}

const fileColumns = ['name', 'type', 'size', 'uploadedBy', 'uploadedAt'] as const;

// What no column shows.
const columnless = new Set(['password', 'files', 'list']);

/** An entity's list as its module describes it; what it leaves out (or without a module): every field, the title first. */
function listOfEntity(
  app: AppSpec | undefined,
  entity: AnyEntity,
  list: ListSpec = moduleOf(app, entity)?.[1].list ?? {},
): ListSpec & Required<Pick<ListSpec, 'columns' | 'hidden'>> {
  const { columns, hidden, sort } = list;

  const paths = fieldPaths(entity).filter((path) =>
    path !== entity.title && !columnless.has(fieldAt(entity, path)?.kind ?? '')
  );
  const every = entity.title === '' ? paths : [entity.title, ...paths];

  return {
    columns: columns ?? (entity.file ? fileColumns : every),
    hidden: hidden ?? (columns === undefined ? every.filter((path) => fieldAt(entity, path)?.kind === 'longText') : []),
    ...(sort === undefined ? {} : { sort }),
  };
}

/** The path of the field a place shows. */
const pathOfView = (view: FieldViewSpec): string => (typeof view === 'string' ? view : view.field);

import type { DialogWidth } from 'picoui';

import type { AnyAction, AnyEntity, BaseRecord, SortDirection } from '../api/index.js';
import { fieldAt, fieldPaths } from './model.js';

export type {
  FieldViewOf,
  FormItemOf,
  FormLayoutOf,
  ListActionView,
  ListTabView,
  ListViewOf,
  RecordPageView,
  RelatedListOf,
  RelatedTabView,
  TabListOf,
};
export { completeList, OVERVIEW, pathOfView };

// How a place shows an entity, for any stack: `C` is what the stack renders (React's `ReactNode`).

/** A field a place shows: its path, or its path and what the app shows of the record instead. */
type FieldViewOf<C> = string | {
  readonly field: string;
  render(record: never): C;
};

/** A field of a form's layout: its name, or its name and what the app shows for it (`render`, with its binding). */
type FormItemOf<C> = string | { readonly field: string; render(bind: unknown): C };

/** A form's fields in their order; an array of several is one row. */
type FormLayoutOf<C> = readonly (FormItemOf<C> | readonly FormItemOf<C>[])[];

/** A list as an app describes it; what is not there is the kit's choice. */
type ListViewOf<View> = {
  readonly columns?: readonly View[];
  readonly hidden?: readonly string[];
  readonly sort?: { readonly field: string; readonly direction: SortDirection };
  /** What an expanded row shows of its record. */
  readonly detail?: readonly View[];
};

/**
 * An action on a list's records: itself, or with how it shows. With an `icon` (a CSS image) it is a button of each row
 * too; `width` and `maximizable` are its form's dialog's.
 */
type ListActionView = AnyAction | {
  readonly action: AnyAction;
  readonly icon?: string;
  readonly width?: DialogWidth;
  readonly maximizable?: boolean;
};

/** A list in a record page's tab. */
type TabListOf<View> = ListViewOf<View> & { readonly actions?: readonly ListActionView[] };

/** A tab's list of the records that point to this one. */
type RelatedListOf<View> = TabListOf<View> & {
  /** The relation field by whose records the list is in groups, in their order, the empty ones too. */
  readonly group?: string;
  /** Numbers by the records' places: `2`, in a group `2.1`. */
  readonly numbered?: boolean;
  /** The number field whose sum each group's header shows. */
  readonly sum?: string;
};

/** A record page's tab of the records of an entity (or a link) that point to this record. */
type RelatedTabView<C> = {
  readonly kind: 'related';
  readonly entity: AnyEntity;
  readonly list: RelatedListOf<FieldViewOf<C>>;
};

/** A record page's tab that lists the records of another entity a query of the record finds. */
type ListTabView<C> = {
  readonly kind: 'list';
  readonly entity: AnyEntity;
  readonly list: TabListOf<FieldViewOf<C>>;
  where(record: BaseRecord): Readonly<Record<string, unknown>>;
};

/**
 * A record's page as an app describes it. An `object` that is nothing else is a component of the app's: only the stack
 * knows what it is.
 */
type RecordPageView<C> = {
  /** In place of the whole page. */
  readonly component?: object;
  readonly subtitle: readonly FieldViewOf<C>[];
  readonly fields?: readonly FieldViewOf<C>[] | object;
  readonly actions: readonly AnyAction[];
  readonly tabs?: Readonly<Record<string, object | ListTabView<C> | RelatedTabView<C>>>;
};

/** The key of a record page's first tab: its path is the record's own. */
const OVERVIEW = 'overview';

const fileColumns = ['name', 'type', 'size', 'uploadedBy', 'uploadedAt'] as const;

// What no column shows.
const columnless = new Set(['password', 'files', 'list']);

/** An entity's list with what its description leaves out: every field, the title first, long texts hidden. */
function completeList<View>(
  entity: AnyEntity,
  { columns, hidden, sort, detail }: ListViewOf<View> = {},
): ListViewOf<View | string> & Required<Pick<ListViewOf<View | string>, 'columns' | 'hidden'>> {
  const paths = fieldPaths(entity).filter((path) =>
    path !== entity.title && !columnless.has(fieldAt(entity, path)?.kind ?? '')
  );
  const every = entity.title === '' ? paths : [entity.title, ...paths];

  return {
    columns: columns ?? (entity.file ? fileColumns : every),
    hidden: hidden ?? (columns === undefined ? every.filter((path) => fieldAt(entity, path)?.kind === 'longText') : []),
    ...(sort === undefined ? {} : { sort }),
    ...(detail === undefined ? {} : { detail }),
  };
}

/** The path of the field a place shows. */
const pathOfView = (
  view: string | { readonly field: string },
): string => (typeof view === 'string' ? view : view.field);

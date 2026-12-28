import type { DialogWidth } from 'picoui';

import type { AnyAction, AnyEntity, BaseRecord, SortDirection } from '../api/index.js';
import { fieldAt, fieldPaths } from './model.js';
import { isList } from './utils.js';

export type {
  BlocksOf,
  FieldViewOf,
  FormItemOf,
  FormLayoutOf,
  LayoutOf,
  ListActionView,
  ListSort,
  ListSortOption,
  ListTabView,
  ListViewOf,
  RecordLayoutOf,
  RecordPageView,
  RelatedListOf,
  RelatedTabView,
  RowsOf,
  SectionOf,
  TabListOf,
  TabOf,
};
export { completeList, isBeside, isSection, isTab, itemsOf, mapLayout, OVERVIEW, pathOfView, runsOf, sortOf };

// How a place shows an entity, for any stack: `C` is what the stack renders (React's `ReactNode`).

/** A field a place shows: its path, or its path and what the app shows of the record instead. */
type FieldViewOf<C> = string | {
  readonly field: string;
  render(record: never): C;
};

/** A field of a form's layout: its name, or its name and what the app shows for it (`render`, with its binding). */
type FormItemOf<C> = string | { readonly field: string; render(bind: unknown): C };

/** Fields in their order; an array of several is one row. */
type RowsOf<Item> = readonly (Item | readonly Item[])[];

/** Fields under a heading: the app's text of this key. */
type SectionOf<Item> = { readonly section: string; readonly fields: RowsOf<Item> };

/** Fields in their order, in rows and in sections; an array of several sections is side by side. */
type BlocksOf<Item> = readonly (Item | readonly Item[] | SectionOf<Item> | readonly SectionOf<Item>[])[];

/** The fields of a tab, whose label is the app's text of this key; tabs after each other are one bar of them. */
type TabOf<Item> = { readonly tab: string; readonly fields: BlocksOf<Item> };

/** Fields in their order, in rows, in sections and in tabs. */
type LayoutOf<Item> = readonly (BlocksOf<Item>[number] | TabOf<Item>)[];

/** A form's fields. */
type FormLayoutOf<C> = LayoutOf<FormItemOf<C>>;

/** The fields a record shows. */
type RecordLayoutOf<C> = LayoutOf<FieldViewOf<C>>;

/** The sort a list starts with, as the kit reads it. */
type ListSort = { readonly field: string; readonly direction: SortDirection };

/** The same as an app writes it: a field, ascending, or a field with its direction (`{ start: 'desc' }`). */
type ListSortOption = string | Readonly<Record<string, SortDirection>>;

/** A list as an app describes it; what is not there is the kit's choice. */
type ListViewOf<View> = {
  readonly columns?: readonly View[];
  readonly hidden?: readonly string[];
  readonly sort?: ListSort;
  /** The fields with a filter, columns or not; without it, the columns. */
  readonly filters?: readonly string[];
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
  readonly fields?: RecordLayoutOf<C> | object;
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
  { columns, hidden, sort, filters, detail }: ListViewOf<View> = {},
): ListViewOf<View | string> & Required<Pick<ListViewOf<View | string>, 'columns' | 'hidden'>> {
  const paths = fieldPaths(entity).filter((path) =>
    path !== entity.title && !columnless.has(fieldAt(entity, path)?.kind ?? '')
  );
  const every = entity.title === '' ? paths : [entity.title, ...paths];

  return {
    columns: columns ?? (entity.file ? fileColumns : every),
    hidden: hidden ?? (columns === undefined ? every.filter((path) => fieldAt(entity, path)?.kind === 'longText') : []),
    ...(sort === undefined ? {} : { sort }),
    ...(filters === undefined ? {} : { filters }),
    ...(detail === undefined ? {} : { detail }),
  };
}

/** A list's sort as the kit reads it. */
function sortOf(sort: ListSortOption | undefined): ListSort | undefined {
  const [first] = typeof sort === 'string' ? [[sort, 'asc'] as const] : Object.entries(sort ?? {});

  return first === undefined ? undefined : { field: first[0], direction: first[1] };
}

/** The path of the field a place shows. */
const pathOfView = (
  view: string | { readonly field: string },
): string => (typeof view === 'string' ? view : view.field);

type Entry<Item> = LayoutOf<Item>[number];

const isSection = <Item>(entry: Entry<Item>): entry is SectionOf<Item> => isObjectWith(entry, 'section');

const isTab = <Item>(entry: Entry<Item>): entry is TabOf<Item> => isObjectWith(entry, 'tab');

/** Whether an entry is sections side by side. */
const isBeside = <Item>(entry: Entry<Item>): entry is readonly SectionOf<Item>[] =>
  isList(entry) && entry.length > 0 && entry.every((each) => isObjectWith(each, 'section'));

const isObjectWith = (value: unknown, key: string): boolean =>
  typeof value === 'object' && value !== null && key in value;

/** The fields of a layout, without its rows, sections and tabs. */
const itemsOf = <Item>(layout: LayoutOf<Item>): readonly Item[] =>
  layout.flatMap((entry): readonly Item[] => {
    if (isSection(entry) || isTab(entry)) {
      return itemsOf<Item>(entry.fields);
    }

    return isBeside(entry) ? itemsOf<Item>(entry) : isList(entry) ? entry as readonly Item[] : [entry as Item];
  });

/** The same layout with others in place of each field; a row, a section or a tab that is left without any goes. */
const mapLayout = <From, To>(layout: LayoutOf<From>, toItems: (item: From) => readonly To[]): LayoutOf<To> =>
  layout.flatMap((entry): LayoutOf<To> => {
    if (!isTab(entry)) {
      return mapBlocks([entry], toItems);
    }

    const fields = mapBlocks(entry.fields, toItems);

    return fields.length === 0 ? [] : [{ tab: entry.tab, fields }];
  });

const mapBlocks = <From, To>(blocks: BlocksOf<From>, toItems: (item: From) => readonly To[]): BlocksOf<To> =>
  blocks.flatMap((entry): BlocksOf<To> => {
    if (isSection(entry)) {
      return mapSection(entry, toItems);
    }

    if (isBeside(entry)) {
      const sections = entry.flatMap((section) => mapSection(section, toItems));

      return sections.length === 0 ? [] : [sections];
    }

    return mapRows([entry as From | readonly From[]], toItems);
  });

function mapSection<From, To>(
  { section, fields: rows }: SectionOf<From>,
  toItems: (item: From) => readonly To[],
): readonly SectionOf<To>[] {
  const fields = mapRows(rows, toItems);

  return fields.length === 0 ? [] : [{ section, fields }];
}

const mapRows = <From, To>(rows: RowsOf<From>, toItems: (item: From) => readonly To[]): RowsOf<To> =>
  rows.flatMap((entry): RowsOf<To> => {
    if (!isList(entry)) {
      return toItems(entry as From);
    }

    const row = (entry as readonly From[]).flatMap(toItems);

    return row.length === 0 ? [] : [row];
  });

/** What of a layout is one after the other: a bar of tabs, or everything up to the next one. */
type LayoutRun<Item> =
  | { readonly kind: 'tabs'; readonly tabs: readonly TabOf<Item>[] }
  | { readonly kind: 'blocks'; readonly blocks: BlocksOf<Item> };

function runsOf<Item>(layout: LayoutOf<Item>): readonly LayoutRun<Item>[] {
  const runs: ({ kind: 'tabs'; tabs: TabOf<Item>[] } | { kind: 'blocks'; blocks: BlocksOf<Item>[number][] })[] = [];

  for (const entry of layout) {
    const last = runs.at(-1);

    if (isTab(entry)) {
      if (last?.kind === 'tabs') {
        last.tabs.push(entry);
      } else {
        runs.push({ kind: 'tabs', tabs: [entry] });
      }
    } else if (last?.kind === 'blocks') {
      last.blocks.push(entry);
    } else {
      runs.push({ kind: 'blocks', blocks: [entry] });
    }
  }

  return runs;
}

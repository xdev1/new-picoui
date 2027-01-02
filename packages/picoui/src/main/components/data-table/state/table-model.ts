import type {
  FooterMode,
  PagerPosition,
  RowActionLook,
  SelectionAppearance,
  TableDensity,
  TableFilterPlacement,
} from '../../../api/elements/data-table/data-table.js';
import type {
  ColumnSort,
  FieldOption,
  GroupBy,
  I18nAdapter,
  MenuEntry,
  RowLoader,
  RowPage,
  RowSource,
  SavedFilters,
  TableAction,
  TableContent,
  TableControllerOptions,
  TableFilter,
  TableFilters,
  TableLayout,
} from '../../../index.js';
import { createLocalizer } from '../../shared/texts.js';
import {
  columnItems,
  contextMenuItems,
  defaultActionOf,
  generalToolbarItems,
  groupContextMenuItems,
  groupItems,
  pinnedToolbarItems,
  selectionModeOf,
  selectionToolbarItems,
} from '../core/actions.js';
import { sameValue, withoutKey } from '../core/filters.js';
import type { RowGroupEntry } from '../core/grouping.js';
import { flatRows, groupedLinesOf, groupKeyOf, moveInSegments, rowGroupsOf, segmentsOf } from '../core/grouping.js';
import { textOf, withHeaders } from '../core/headers.js';
import { withKey } from '../core/keys.js';
import type { ResolvedColumn } from '../core/layout.js';
import { createLayout, withoutHidden } from '../core/layout.js';
import { menuEntriesOf } from '../core/menu-entries.js';
import { gridOf } from '../core/table-grid.js';
import { localeOf } from '../core/texts.js';
import { builtInFilterOf, selectedValuesOf } from '../filters.js';
import { ColumnState } from './column-state.js';
import type { Filters } from './filter-drawer-state.js';
import { FilterDrawerState } from './filter-drawer-state.js';
import { RowEditState } from './row-edit.js';
import { RowMoves } from './row-moves.js';
import { RowSelection } from './row-selection.js';

export type { ContextTarget, FilterEntry, FormField, TableModelHost, TableSettings, TableView };
export { DEFAULT_PAGE_SIZE, defaultPageSizeOptions, TableModel };

const DEFAULT_PAGE_SIZE = 25;
const defaultPageSizeOptions: readonly number[] = [10, 25, 50, 100];

// The loading indicator shows only after this long (ms): a fast load shows none.
const SPINNER_DELAY = 200;

const noKeys: ReadonlySet<string> = new Set();
const noFilters: Filters = {};
const noLabels: ReadonlyMap<string, string> = new Map();

// The settings of a table that do not depend on its rows: the element's attributes and properties.
type TableSettings = {
  density: TableDensity;
  // Set: the app fixes the layout. Not set: the user chooses (the column menu).
  layout: TableLayout | undefined;
  footer: FooterMode;
  pagerPosition: PagerPosition;
  // Where the filters open, decided: never `auto`.
  filterPlacement: Exclude<TableFilterPlacement, 'auto'>;
  striped: boolean;
  searchable: boolean;
  reloadable: boolean;
  showTotal: boolean;
  selectableGroups: boolean;
  rowActionLook: RowActionLook;
  selectionAppearance: SelectionAppearance;
  pageSizeOptions: readonly number[] | undefined;
  savedFilters: SavedFilters | undefined;
};

// What the model needs of the element it belongs to.
type TableModelHost<Row> = {
  // The controller's options, as they are now (`update()` replaces them).
  options: () => TableControllerOptions<Row>;
  settings: () => TableSettings;
  i18n: () => I18nAdapter | undefined;
  // The page size the table starts with.
  pageSize: number;
  // The grid element (`role="table"`), to measure.
  grid: () => HTMLElement | null;
  // Whether the fields of the row's form are valid; each invalid one shows its message.
  validate: () => boolean;
  // Something changed: render soon.
  render: () => void;
  selectionChanged: () => void;
};

// What a context menu is opened on: a data row (or its detail row), or a group header, by its key.
type ContextTarget = { type: 'row' | 'group'; key: string };

// A filter of the table as the drawer and the pills need it.
type FilterEntry = { key: string; label: string; filter: TableFilter };

// A field of the edit form: a column with an editor, or an extra field.
type FormField<Row> = { key: keyof Row & string; label: string; edit: NonNullable<ResolvedColumn<Row>['edit']> };

// What the views render: see `TableModel.view()`.
type TableView<Row> = ReturnType<TableModel<Row>['view']>;

// The state and behavior of a data table, without any rendering: the query (paging, sorting, the search, the filters)
// and the load, put together with the parts beside it (selection, editing, moving rows, the columns, the filter
// drawer). The views render what `view()` gives, and call its methods.
class TableModel<Row> {
  readonly #host: TableModelHost<Row>;

  readonly selection: RowSelection<Row>;

  readonly edit: RowEditState<Row>;

  readonly moves: RowMoves<Row>;

  readonly columns: ColumnState;

  readonly drawer: FilterDrawerState;

  // Tells this table's ids from another's.
  readonly id: string;

  #sort: ColumnSort | undefined;

  // What is typed into the search box (a draft), and what is searched for.
  #searchText = '';

  #search = '';

  #filters: Filters;

  #page = 1;

  #pageSize: number;

  #result: RowPage<Row> = { rows: [], total: 0 };

  // The page and the page size of the rows shown (of the last finished load): the footer shows them, not the requested
  // ones, so it changes together with the rows.
  #shown: { page: number; pageSize: number };

  #loading = false;

  #loaded = false;

  // The last load failed: the table shows that in place of its rows, until a load succeeds.
  #loadFailed = false;

  #spinnerVisible = false;

  #spinnerTimer: ReturnType<typeof setTimeout> | undefined;

  #loadAbort: AbortController | undefined;

  #expanded = noKeys;

  // Collapsed groups, by key: a matter of the view (no new load), kept across loads.
  #collapsed = noKeys;

  // The layout the user chose in the column menu (only while the app fixes none).
  #layoutChoice: TableLayout = 'auto';

  // The table is narrower than the cards' breakpoint.
  #narrow = false;

  // What a screen reader hears after a move ("Moved to position 3").
  #announcement = '';

  // The source reported a change: a reload is due (it waits while the edit form or the filters are open).
  #sourceChanged = false;

  #endSourceChanges: (() => void) | undefined;

  // The labels of the values chosen in an autocomplete filter, by filter key: its options come and go, the pill needs
  // them.
  readonly #filterLabels = new Map<string, Map<string, string>>();

  // The values whose labels an autocomplete filter was asked for, by filter key: each once.
  readonly #askedLabels = new Map<string, Set<string>>();

  // What the app rendered for a row (cells, details), by row object: asked once per row, so a node keeps its state.
  #content = new Map<Row, Map<string, TableContent | null | undefined>>();

  readonly #controls = new Map<string, { revision: string; content: TableContent }>();

  constructor(host: TableModelHost<Row>) {
    const options = host.options();

    this.#host = host;
    this.id = `data-table-${++lastId}`;
    this.#pageSize = host.pageSize;
    this.#shown = { page: 1, pageSize: host.pageSize };
    // A table whose rows can be moved has no column sorting: the moved order is the order.
    this.#sort = options.reorder === undefined ? options.defaultSort : undefined;
    this.#filters = initialFilters(options.defaultFilters, options.filters);
    this.#page = Math.max(1, Math.trunc(options.defaultPage ?? 1));
    this.#search = (options.defaultSearch ?? '').trim();
    this.#searchText = this.#search;

    this.selection = new RowSelection({
      mode: () => selectionModeOf(host.options().actions ?? []),
      rows: () => this.#rows(),
      keyOf: this.keyOf,
      changed: () => {
        host.selectionChanged();
        host.render();
      },
    });

    this.edit = new RowEditState({
      validate: () => host.validate(),
      saveRow: () => host.options().saveRow,
      createRow: () => host.options().createRow,
      hasFields: () => this.#formFields(this.#allColumns()).length > 0,
      rows: () => this.#rows(),
      keyOf: this.keyOf,
      blocked: () => this.#loading || this.drawer.isOpen,
      saveFailedText: () => this.#text()('tableSaveFailed', null),
      replaceRow: (key, row) =>
        this.#replaceRows((rows) => rows.map((each) => (this.keyOf(each) === key ? row : each))),
      insertRow: (row) => this.#insertRow(row),
      changed: () => this.#changed(),
    });

    this.moves = new RowMoves({
      reorder: () => host.options().reorder,
      saveFailed: () => this.#load(),
      changed: host.render,
    });

    this.columns = new ColumnState({ grid: host.grid, changed: host.render }, initiallyHidden(options.columns));

    this.drawer = new FilterDrawerState({
      filters: () => this.#filters,
      apply: (filters) => this.applyFilters(filters),
      savedFilters: () => host.settings().savedFilters,
      saveFailedText: () => this.#text()('tableSaveFilterFailed', null),
      changed: () => {
        this.#askFilterLabels(this.drawer.draft);
        this.#changed();
      },
    });

    if (options.reorder !== undefined && hasSortableColumn(options.columns)) {
      console.warn('DataTable: `sortable` columns are ignored in a table with `reorder` (its rows are moved).');
    }
  }

  readonly keyOf = (row: Row): string => String(row[this.#host.options().rowKey ?? ('id' as keyof Row)]);

  get pageSize(): number {
    return this.#pageSize;
  }

  // The first load, and the source's reports of its changes.
  start(): void {
    this.#listenToSource();
    this.#askFilterLabels(this.#filters);
    this.#load();
  }

  // The controller got other options (`update()`): shown with what the table has (its page, sort, selection, hidden
  // columns), without a new load. Only a filter that is no longer defined goes, with its load.
  optionsChanged(previous: TableControllerOptions<Row>): void {
    const options = this.#host.options();

    if (options.source !== previous.source) {
      this.#endSourceChanges?.();
      this.#listenToSource();
    }

    // What the app rendered for a row came from the parts before.
    if (
      options.columns !== previous.columns
      || options.renderDetail !== previous.renderDetail
      || options.renderGroup !== previous.renderGroup
    ) {
      this.refreshContent();
    }

    const defined = new Set(Object.keys(options.filters ?? {}));
    const kept = Object.fromEntries(Object.entries(this.#filters).filter(([key]) => defined.has(key)));

    this.applyFilters(kept);
    this.#host.render();
  }

  #listenToSource(): void {
    const { source } = this.#host.options();
    const onChange = typeof source === 'function' ? undefined : source.onChange;
    let pending = false;

    // All the reports of one task give one reload.
    this.#endSourceChanges = onChange?.(() => {
      if (!pending) {
        pending = true;
        queueMicrotask(() => {
          pending = false;
          this.#sourceChanged = true;
          this.#changed();
        });
      }
    });
  }

  // The table goes: the running load is aborted, the source no longer listened to.
  dispose(): void {
    this.#endSourceChanges?.();
    this.#endSourceChanges = undefined;
    this.#loadAbort?.abort();
    clearTimeout(this.#spinnerTimer);
    this.drawer.dispose();
  }

  // The language changed: the app's content is asked again.
  refreshContent(): void {
    this.#content = new Map();
  }

  // The current page again, with page size, sort, search and filters kept. Selection and details are cleared, like on
  // every new load. A page that no longer exists goes to the last one.
  reload(): void {
    this.#resetView();
    this.#load();
  }

  sortBy(key: string): void {
    if (this.#host.options().reorder !== undefined) {
      return;
    }

    this.#resetView();
    this.#page = 1;
    this.#sort = { key, direction: this.#sort?.key === key && this.#sort.direction === 'asc' ? 'desc' : 'asc' };
    this.#load();
  }

  goToPage(page: number): void {
    const next = Math.min(Math.max(page, 1), this.#pageCount(this.#pageSize));

    if (next !== this.#page) {
      this.#resetView();
      this.#page = next;
      this.#load();
    }
  }

  // The same size changes nothing (it would clear the selection and go back to page 1).
  changePageSize(pageSize: number): void {
    if (pageSize !== this.#pageSize) {
      this.#resetView();
      this.#pageSize = pageSize;
      this.#page = 1;
      this.#load();
    }
  }

  // What is typed is only a draft: it is searched for on Enter. Emptying the box removes the search at once.
  changeSearchText(text: string): void {
    this.#searchText = text;

    if (text.trim() === '') {
      this.#applySearch('');
    }

    this.#host.render();
  }

  submitSearch(): void {
    this.#applySearch(this.#searchText);
  }

  clearSearch(): void {
    this.#searchText = '';
    this.#applySearch('');
    this.#host.render();
  }

  // New filters (all of them at once) start on the first page and clear the selection. Equal filters do nothing.
  applyFilters(filters: Filters): void {
    if (!sameValue(this.#filters, filters)) {
      this.#resetView();
      this.#page = 1;
      this.#askFilterLabels(filters);
      this.#filters = filters;
      this.#load();
    }
  }

  removeFilter(key: string): void {
    this.applyFilters(withoutKey(this.#filters, key));
  }

  // All filters go; an open drawer closes, its draft dropped.
  clearFilters(): void {
    this.drawer.close();
    this.applyFilters(noFilters);
  }

  toggleDetails(key: string): void {
    this.#expanded = withKey(this.#expanded, key, !this.#expanded.has(key));
    this.#host.render();
  }

  // Shows the details of every row that has some, or hides them all.
  toggleAllDetails(): void {
    const keys = this.#rows().filter((row) => hasContent(this.detailOf(row))).map(this.keyOf);

    this.#expanded = keys.every((key) => this.#expanded.has(key)) ? noKeys : new Set(keys);
    this.#host.render();
  }

  toggleGroup(key: string): void {
    this.#collapsed = withKey(this.#collapsed, key, !this.#collapsed.has(key));
    this.#host.render();
  }

  chooseLayout(layout: TableLayout): void {
    this.#layoutChoice = layout;
    this.#host.render();
  }

  // The table became narrower or wider than the cards' breakpoint.
  setNarrow(narrow: boolean): void {
    if (narrow !== this.#narrow) {
      this.#narrow = narrow;
      this.#host.render();
    }
  }

  // Moves a row (the line `from`) into the slot `slot` of the other lines (see `moveInSegments`; with groups, also into
  // another group): at once on the screen, then `reorder` saves it. Nothing when nothing would change.
  moveLine(from: number, slot: number): void {
    const view = this.view();
    const line = view.lines[from];
    const isCollapsed = (key: string) => this.#collapsed.has(key);

    if (!view.canReorder || this.#loading || line?.type !== 'row') {
      return;
    }

    const plan = moveInSegments(view.segments, line.index, slot, isCollapsed);

    if (plan === undefined) {
      return;
    }

    const { collapse, expand } = this.moves.move(plan, view.segments, this.#host.options().groupBy !== undefined);

    if (collapse !== undefined) {
      this.#collapsed = withKey(this.#collapsed, collapse, true);
    }

    if (expand !== undefined) {
      this.#collapsed = withKey(this.#collapsed, expand, false);
    }

    this.#announcement = this.#text()('tableMovedTo', { position: plan.index + 1 });
  }

  // An autocomplete filter notes the labels of the options it showed, for the pill of its value.
  noteFilterLabels(key: string, options: readonly { value: string; label: string }[]): void {
    const labels = this.#filterLabels.get(key) ?? new Map<string, string>();

    for (const option of options) {
      labels.set(option.value, option.label);
    }

    this.#filterLabels.set(key, labels);
  }

  // Asks the autocomplete filters for the labels of the values nobody chose in them (a saved filter's, a default one's).
  // Until they are there a value shows as "…", without one as itself.
  #askFilterLabels(filters: Filters): void {
    for (const [key, value] of Object.entries(filters)) {
      const filter = this.#host.options().filters?.[key];
      const spec = filter && builtInFilterOf(typeof filter === 'object' && 'filter' in filter ? filter.filter : filter);

      if (spec?.kind !== 'autocomplete' || spec.settings.optionsOf === undefined) {
        continue;
      }

      const asked = this.#askedLabels.get(key) ?? new Set<string>();
      const labels = this.#filterLabels.get(key) ?? new Map<string, string>();
      const values = selectedValuesOf(value).filter((each) => !asked.has(each) && !labels.has(each));

      if (values.length === 0) {
        continue;
      }

      this.#askedLabels.set(key, asked);
      this.#filterLabels.set(key, labels);

      for (const each of values) {
        asked.add(each);
        labels.set(each, '…');
      }

      void this.#loadFilterLabels(spec.settings.optionsOf, values, labels);
    }
  }

  async #loadFilterLabels(
    optionsOf: (values: readonly string[]) => Promise<readonly FieldOption[]>,
    values: readonly string[],
    labels: Map<string, string>,
  ): Promise<void> {
    let options: readonly FieldOption[] = [];

    try {
      options = await optionsOf(values);
    } catch (error) {
      console.error(error);
    }

    for (const value of values) {
      labels.set(value, options.find((option) => option.value === value)?.label ?? value);
    }

    this.#host.render();
  }

  filterLabelsOf(key: string): ReadonlyMap<string, string> {
    return this.#filterLabels.get(key) ?? noLabels;
  }

  // What the app renders in a cell (`render`); `undefined` without it (the row's value as text). Asked once per row.
  cellOf(row: Row, column: ResolvedColumn<Row>): TableContent | undefined {
    return column.render === undefined
      ? undefined
      : this.#contentOf(row, `cell:${column.key}`, () => column.render?.(row)) ?? undefined;
  }

  // The details of a row (`renderDetail`); nothing for a row without.
  detailOf(row: Row): TableContent | null | undefined {
    const { renderDetail } = this.#host.options();

    return renderDetail === undefined ? undefined : this.#contentOf(row, 'detail', () => renderDetail(row));
  }

  // What the app made for a place that lives longer than a render (a filter's own control, an editor): made once per
  // `revision` of the place, so the control keeps its state while it is shown.
  controlOf(slot: string, revision: string, make: () => TableContent): TableContent {
    const known = this.#controls.get(slot);

    if (known?.revision === revision) {
      return known.content;
    }

    const content = make();

    this.#controls.set(slot, { revision, content });

    return content;
  }

  // What the app renders in a group's header (`renderGroup`). Asked again on every render: a group is a new object
  // each time (its rows and total change with a move).
  groupContentOf(group: RowGroupEntry<Row>): TableContent | undefined {
    return this.#host.options().renderGroup?.(group);
  }

  // A toolbar's action: a general one alone, a multi-row one with the selected rows, a single-row one with the only one.
  invokeFromToolbar(action: TableAction<Row>): void {
    const rows = this.selection.selectedRows;
    const [only] = rows;

    if (action.type === 'general') {
      action.onClick();
    } else if (action.type === 'multiRow') {
      action.onClick(rows);
    } else if (action.type === 'singleRow' && only !== undefined) {
      action.onClick(only);
    }
  }

  invokeForRow(row: Row, action: TableAction<Row>): void {
    if (action.type === 'singleRow') {
      action.onClick(row);
    }
  }

  invokeForGroup(group: RowGroupEntry<Row>, action: TableAction<Row>): void {
    if (action.type === 'group') {
      action.onClick(group);
    }
  }

  // A double click on a row runs its default action.
  runDefaultAction(row: Row): void {
    defaultActionOf(this.#actions(), row)?.onClick(row);
  }

  // The entries of the context menu of a row or a group header; none where the browser's own menu shows. On a row,
  // like a file manager: a row that is not selected becomes the only selected one; on a selected row the selection
  // stays. With several selected rows the menu is about all of them: no single-row actions.
  contextMenuOf(target: ContextTarget): MenuEntry[] {
    const actions = this.#actions();
    const view = this.view();

    if (target.type === 'group') {
      const group = view.rowGroups?.find((each) => each.key === target.key);

      return group === undefined
        ? []
        : menuEntriesOf(groupContextMenuItems(actions), (action) => this.invokeForGroup(group, action));
    }

    const row = view.rows.find((each) => this.keyOf(each) === target.key);
    const mode = view.selection;

    if (row === undefined || target.key === this.edit.current?.key) {
      return [];
    }

    const wasSelected = this.selection.isSelected(target.key);
    const rows: readonly Row[] = mode !== 'multi' ? [] : wasSelected ? this.selection.selectedRows : [row];
    const items = contextMenuItems<Row>(actions, mode, rows.length <= 1, row);

    if (items.length > 0 && mode !== 'none' && !wasSelected) {
      this.selection.selectOnly(target.key);
    }

    return menuEntriesOf(items, (action) => {
      if (action.type === 'general') {
        action.onClick();
      } else if (action.type === 'singleRow') {
        action.onClick(row);
      } else if (action.type === 'multiRow') {
        action.onClick(rows);
      }
    });
  }

  // Everything the views render, computed from the state as it is now.
  view() {
    const options = this.#host.options();
    const settings = this.#host.settings();
    const i18n = this.#host.i18n();
    const text = this.#text();
    const actions = this.#actions();
    const selection = selectionModeOf(actions);
    const edit = this.edit.current;

    // All columns (for the filters' labels, the column menu and the edit form), and the ones shown.
    const allColumns = this.#allColumns();
    const allLayout = createLayout(allColumns);
    const layout = createLayout(withoutHidden(allColumns, this.columns.hidden));

    const segments = this.#segments();
    const rows = flatRows(segments);
    const grouped = options.groupBy !== undefined;
    const rowGroups = grouped ? rowGroupsOf(segments, this.#result.groups, this.moves.moved?.deltas) : undefined;
    const lines = groupedLinesOf(segments, rowGroups, (key) => this.#collapsed.has(key));

    const rowsWithDetails = rows.filter((row) => hasContent(this.detailOf(row)));
    const hasDetails = rowsWithDetails.length > 0;
    const groupActions = grouped ? groupItems(actions) : [];
    // Without any data row, there is no action column (before the first rows it has its place already, so the
    // header does not change with them); a group header has one for its actions.
    const hasActionColumn = (columnItems(actions).length > 0 && (rows.length > 0 || !this.#loaded))
      || (groupActions.length > 0 && segments.some((segment) => segment.key !== undefined));

    const reorderable = options.reorder !== undefined;
    const filterCount = Object.keys(this.#filters).length;
    // Rows can be moved only without search and filters (where a row lands among the hidden ones is unclear), within
    // the page. A single row can still move into another group (e.g. an empty one).
    const canReorder = reorderable && this.#search === '' && filterCount === 0 && edit === undefined
      && (rows.length > 1 || (rows.length === 1 && segments.length > 1));

    const grid = gridOf({
      reorderable,
      selection,
      hasDetails,
      hasActionColumn,
      layout,
      columnWidths: this.columns.widths,
    });

    const pageSizeOptions = [...new Set([...(settings.pageSizeOptions ?? defaultPageSizeOptions), this.#pageSize])]
      .sort((a, b) => a - b);
    const shownPageCount = this.#pageCount(this.#shown.pageSize);
    const layoutMode = settings.layout ?? this.#layoutChoice;
    const filters = filterEntries(
      options.filters,
      allLayout.leaves.map(({ column }) =>
        column.header === undefined ? [column.key, column.key] : [column.key, column.header]
      ),
    );
    const selectedRows = this.selection.selectedRows;

    const selectionActions = selectionToolbarItems(actions, selectedRows.length, selectedRows[0]);

    return {
      // Not the `this` type: the declarations (`dist/types/`) cannot name it in an inferred type.
      model: this as TableModel<Row>,
      id: this.id,
      text,
      locale: localeOf(i18n),
      settings,

      title: options.title,
      subtitle: options.subtitle,
      empty: options.empty,
      emptyText: text(
        filterCount > 0 ? 'tableEmptyFilters' : this.#search === '' ? 'tableEmpty' : 'tableEmptySearch',
        null,
      ),
      // Empty groups of the source are shown too: only a page without any line is empty.
      isEmpty: this.#loaded && !this.#loadFailed && lines.length === 0 && edit?.isNew !== true,
      loadFailed: this.#loadFailed,
      // Before the first rows: their place says that they load.
      isFirstLoad: !this.#loaded && !this.#loadFailed,

      // The rows as cards: the app's layout, else the user's choice; `auto`: below the breakpoint.
      cards: layoutMode === 'cards' || (layoutMode === 'auto' && this.#narrow),
      layoutChoice: settings.layout === undefined ? this.#layoutChoice : undefined,

      loading: this.#loading,
      loaded: this.#loaded,
      spinnerVisible: this.#spinnerVisible,
      // While a row is edited, the rest of the table is blocked, like while loading.
      blocked: this.#loading || edit !== undefined,

      searchText: this.#searchText,
      filters: this.#filters,
      filterEntries: filters,
      drawer: this.drawer,

      sort: this.#sort,
      total: this.#result.total,
      rows,
      segments,
      rowGroups,
      lines,
      isGroupCollapsed: (key: string) => this.#collapsed.has(key),
      renderGroup: options.renderGroup,

      // The footer: always with rows; `auto` only when there is something to page or to choose (more than one page, or
      // more rows than the smallest page size); `never` not. From the last load, so a new load does not flicker.
      footerShown: rows.length > 0 && (settings.footer === 'always'
        || (settings.footer === 'auto' && (shownPageCount > 1 || this.#result.total > Math.min(...pageSizeOptions)))),
      // What the footer shows: the page, the page size and the number of pages of the rows shown (the last finished
      // load); and what is being loaded instead (a page clicked, a page size chosen), for its indicators.
      shownPage: this.#shown.page,
      shownPageSize: this.#shown.pageSize,
      shownPageCount,
      pendingPage: this.#loading && this.#page !== this.#shown.page && this.#pageSize === this.#shown.pageSize
        ? this.#page
        : undefined,
      pendingPageSize: this.#loading && this.#pageSize !== this.#shown.pageSize ? this.#pageSize : undefined,
      pageSizeOptions,

      allLayout,
      layout,
      grid,
      hasDetails,
      hasActionColumn,
      // Whether the rows have controls (the details' toggle, their actions), by what the table is made of, not by
      // the rows shown: the header row is as high as such a row from the start.
      rowsHaveControls: options.renderDetail !== undefined || columnItems(actions).length > 0,
      allDetailsExpanded: hasDetails && rowsWithDetails.every((row) => this.#expanded.has(this.keyOf(row))),
      isExpanded: (key: string) => this.#expanded.has(key),

      // The entries of the column menu: the hideable columns. The last shown column cannot be hidden.
      columnToggles: allLayout.leaves.filter(({ column }) => column.hideable === true).map(({ column }) => {
        const visible = !this.columns.hidden.has(column.key);

        return {
          key: column.key,
          label: column.header,
          checked: visible,
          disabled: visible && layout.leaves.length <= 1,
        };
      }),

      reorderable,
      canReorder,
      announcement: this.#announcement,

      selection,
      selectedRows,
      // While rows are selected, the selection bar takes the place of the toolbar's bar.
      selectionActive: selection !== 'none' && selectedRows.length > 0,
      // A checkbox in every group header that selects the group's rows: only with multi selection.
      selectableGroups: settings.selectableGroups && selection === 'multi',

      generalActions: generalToolbarItems(actions),
      pinnedActions: pinnedToolbarItems(actions),
      selectionActions,
      // The actions of the action column for one row (`visible`).
      rowActionsFor: (row: Row) => columnItems(actions, row),
      groupActions,
      hasDefaultAction: defaultActionOf(actions) !== undefined,

      edit,
      formFields: this.#formFields(allColumns),
    };
  }

  #text() {
    return createLocalizer(this.#host.i18n());
  }

  #actions() {
    return this.#host.options().actions ?? [];
  }

  // The columns with their headers as texts (a column without one: the app's text, else its key made readable).
  #allColumns() {
    return withHeaders(this.#host.options().columns, this.#host.options().labels, this.#host.i18n());
  }

  // The fields of the edit form: the columns with an editor (also the hidden ones, in their order), then the extra
  // fields (`editFields`, values that are no column).
  #formFields(columns: ReturnType<typeof withHeaders<Row>>): readonly FormField<Row>[] {
    return [
      ...createLayout(columns).leaves.flatMap(({ column: { key, header, edit } }) =>
        edit === undefined ? [] : [{ key, label: header, edit }]
      ),
      ...(this.#host.options().editFields ?? []).map(({ key, label, edit }) => ({ key, label: textOf(label), edit })),
    ];
  }

  // The runs of the page: without `groupBy` one run of all rows, with it the groups (also the empty ones of the
  // source); as the user moved the rows, until the next load.
  #segments() {
    const { groupBy } = this.#host.options();

    return this.moves.moved?.segments ?? segmentsOf(
      this.#result.rows,
      groupBy === undefined ? undefined : (row: Row) => groupKeyOf(row, groupBy),
      this.#result.groups,
    );
  }

  #rows(): readonly Row[] {
    return flatRows(this.#segments());
  }

  #pageCount(pageSize: number): number {
    return Math.max(1, Math.ceil(this.#result.total / pageSize));
  }

  #contentOf(row: Row, key: string, render: () => TableContent | null | undefined): TableContent | null | undefined {
    let ofRow = this.#content.get(row);

    if (ofRow === undefined) {
      ofRow = new Map();
      this.#content.set(row, ofRow);
    }

    if (!ofRow.has(key)) {
      ofRow.set(key, render());
    }

    return ofRow.get(key);
  }

  // Other rows (a new page, page size, sorting, search, new filters, a reload): the selection and the details are
  // cleared. So the selection never spans pages.
  #resetView(): void {
    this.selection.clear();
    this.#expanded = noKeys;
  }

  // A new search starts on the first page, like a new sorting.
  #applySearch(text: string): void {
    const next = text.trim();

    if (next !== this.#search) {
      this.#resetView();
      this.#page = 1;
      this.#search = next;
      this.#load();
    }
  }

  // Loads the page of the query as it is now. A newer load aborts this one: its response, or its rejection, is ignored
  // and not logged.
  #load(): void {
    const { source } = this.#host.options();
    const abort = new AbortController();
    const query = {
      page: this.#page,
      pageSize: this.#pageSize,
      sort: this.#sort,
      search: this.#search,
      filters: { ...this.#filters },
    };

    this.#loadAbort?.abort();
    this.#loadAbort = abort;
    this.#loading = true;
    this.#sourceChanged = false;
    this.#showSpinnerLater();
    this.#host.render();

    loaderOf(source)(query, abort.signal).then(
      (result) => {
        if (!abort.signal.aborted) {
          this.#loaded = true;
          this.#loadFailed = false;
          this.#finishLoad();
          this.#show(result, query.page, query.pageSize);
        }
      },
      (error: unknown) => {
        if (!abort.signal.aborted) {
          // The rows of the load before are for another query (page, sort, filters): none are shown.
          this.#loadFailed = true;
          this.#finishLoad();
          console.error(error);
          this.#showNothing(query.page, query.pageSize);
        }
      },
    );
  }

  #show(result: RowPage<Row>, page: number, pageSize: number): void {
    warnAboutSplitGroups(result.rows, this.#host.options().groupBy);

    this.#result = result;
    this.#shown = { page, pageSize };
    this.#content = new Map();
    this.moves.reset();
    this.edit.drop();
    this.selection.refresh(result.rows);

    // The page no longer exists (fewer rows now): the last one.
    if (this.#page > this.#pageCount(this.#pageSize)) {
      this.#page = this.#pageCount(this.#pageSize);
      this.#load();
    }

    this.#host.render();
  }

  // After a failed load. The page stays the query's: "Try again" asks for it again.
  #showNothing(page: number, pageSize: number): void {
    this.#result = { rows: [], total: 0 };
    this.#shown = { page, pageSize };
    this.#content = new Map();
    this.moves.reset();
    this.edit.drop();
    this.#host.render();
  }

  #finishLoad(): void {
    this.#loading = false;
    this.#spinnerVisible = false;
    clearTimeout(this.#spinnerTimer);
  }

  #showSpinnerLater(): void {
    clearTimeout(this.#spinnerTimer);

    this.#spinnerTimer = setTimeout(() => {
      if (this.#loading) {
        this.#spinnerVisible = true;
        this.#host.render();
      }
    }, SPINNER_DELAY);
  }

  // The saved row of an edit takes the place of the row on the page, without a new load.
  #replaceRows(swap: (rows: readonly Row[]) => readonly Row[]): void {
    this.#result = { ...this.#result, rows: swap(this.#result.rows) };
    this.moves.replaceRows(swap);
    this.selection.refresh(this.#result.rows);
  }

  // A created row comes first on the page (and counts), until the next load puts it where the source has it.
  #insertRow(row: Row): void {
    this.#result = { ...this.#result, rows: [row, ...this.#result.rows], total: this.#result.total + 1 };
    this.moves.insertRow(row);
  }

  // A part's state changed: render, and reload when the source reported a change meanwhile and nothing is open that a
  // reload would drop (the edit form's draft, the filters' draft).
  #changed(): void {
    if (this.#sourceChanged && this.edit.current === undefined && !this.drawer.isOpen) {
      this.reload();
    } else {
      this.#host.render();
    }
  }
}

let lastId = 0;

// The function that loads the rows: the source itself, or its `load`.
function loaderOf<Row>(source: RowSource<Row>): RowLoader<Row> {
  return typeof source === 'function' ? source : source.load;
}

function hasContent(content: TableContent | null | undefined): boolean {
  return content !== null && content !== undefined && content !== '';
}

// The filters a table starts with (`defaultFilters`): only those of a filter of the table (`filters`); the others are
// ignored, and said so while developing.
function initialFilters(defaults: Filters | undefined, filters: TableFilters | undefined): Filters {
  if (defaults === undefined) {
    return noFilters;
  }

  const keys = new Set(Object.keys(filters ?? {}));
  const unknown = Object.keys(defaults).filter((key) => !keys.has(key));

  if (unknown.length > 0) {
    console.warn(`DataTable: \`defaultFilters\` without a filter are ignored: ${unknown.join(', ')}.`);
  }

  return Object.fromEntries(Object.entries(defaults).filter(([key]) => keys.has(key)));
}

// The columns hidden at the start: `hidden` counts only on a `hideable` column (it could not be shown again otherwise).
function initiallyHidden<Row>(columns: TableControllerOptions<Row>['columns']): ReadonlySet<string> {
  const leaves = columns.flatMap((column) => ('columns' in column ? column.columns : [column]));

  return new Set(leaves.filter((column) => column.hideable === true && column.hidden === true).map(({ key }) => key));
}

function hasSortableColumn<Row>(columns: TableControllerOptions<Row>['columns']): boolean {
  return columns.flatMap((column) => ('columns' in column ? column.columns : [column])).some(({ sortable }) =>
    sortable
  );
}

// The filters of the table, in their order, each labeled by its own label, else by the header of the column of its key
// (hidden ones too), else by its key.
// The groups are runs of rows: a source that does not keep a group's rows together shows the group several times.
function warnAboutSplitGroups<Row>(rows: readonly Row[], groupBy: GroupBy<Row> | undefined): void {
  if (groupBy === undefined) {
    return;
  }

  const keys = segmentsOf(rows, (row: Row) => groupKeyOf(row, groupBy)).map((segment) => segment.key);
  const split = [...new Set(keys.filter((key, index) => keys.indexOf(key) !== index))];

  if (split.length > 0) {
    console.warn(
      `DataTable: the rows of a group are not together (${split.map((key) => `"${key ?? ''}"`).join(', ')}): `
        + 'the source must sort by the group first (`localSource()`: its `groupBy`).',
    );
  }
}

function filterEntries(
  filters: TableFilters | undefined,
  columnHeaders: readonly (readonly [key: string, header: string])[],
): readonly FilterEntry[] {
  const headers = new Map(columnHeaders);

  return Object.entries(filters ?? {}).map(([key, entry]) => {
    const labeled = typeof entry === 'object' && 'filter' in entry;

    return {
      key,
      label: labeled ? textOf(entry.label) : headers.get(key) ?? key,
      filter: labeled ? entry.filter : entry,
    };
  });
}

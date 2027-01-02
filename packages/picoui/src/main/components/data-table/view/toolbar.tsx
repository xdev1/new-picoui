/** @jsxRuntime classic */
/** @jsx h */
/** @jsxFrag Fragment */
import { Fragment, h } from '../../shared/vdom/vdom.js';
import { textOf } from '../core/headers.js';
import { summaryOf } from '../filters.js';
import { ColumnMenu, hasColumnMenu, isColumnMenuInHeader } from './column-menu.js';
import type { ViewContext } from './context.js';
import { ToolbarPager } from './footer.js';
import { ActionList, Content, flag, Icon, IconButton, isPresent, Tag } from './parts.js';

export { TableHeading, Toolbar };

type Props<Row> = { context: ViewContext<Row> };

// The title and the subtitle, above everything else of the table.
function TableHeading<Row>({ context }: Props<Row>) {
  const { view, place } = context;
  const title = view.title === undefined ? undefined : typeof view.title === 'function' ? view.title() : view.title;
  const subtitle = view.subtitle === undefined
    ? undefined
    : typeof view.subtitle === 'function'
    ? view.subtitle()
    : view.subtitle;

  if (!isPresent(title) && !isPresent(subtitle)) {
    return null;
  }

  return (
    <div class="data-table__heading">
      {isPresent(title) && (
        <div class="data-table__title">
          <Content content={title} place={place} />
          {/* The total of the last finished load: not before the first one, not after a failed one. */}
          {view.settings.showTotal && view.loaded && !view.loadFailed && (
            <span class="data-table__title-total">{view.text('tableTotalCount', { count: view.total })}</span>
          )}
        </div>
      )}
      {isPresent(subtitle) && (
        <div class="data-table__subtitle">
          <Content content={subtitle} place={place} />
        </div>
      )}
    </div>
  );
}

// Below the heading: the bar, then the pills of the active filters. While rows are selected, the selection bar takes
// the bar's place, with the same height (nothing below moves).
function Toolbar<Row>({ context }: Props<Row>) {
  const { view } = context;

  return (
    // While a row is edited, the toolbar is blocked too (also the search box and the filter button).
    <div class="data-table__toolbar" inert={view.edit !== undefined} data-blocked={flag(view.edit !== undefined)}>
      {view.selectionActive ? <SelectionBar context={context} /> : <Bar context={context} />}
      <FilterPills context={context} />
    </div>
  );
}

// The bar: the pinned actions (e.g. "Up"), Reload and the search box at the start, then the free space, the filter
// button, the general actions, the column menu and, with `pager-position="toolbar"`, the pager. While loading,
// everything is blocked except the search box and the filter button: a new search or new filters replace the running
// load, and the search box must not lose its focus while the user types. While the filter drawer is open, everything
// but the filter button is blocked.
function Bar<Row>({ context }: Props<Row>) {
  const { view, model } = context;
  const { text, settings } = view;
  const drawerOpen = view.drawer.isOpen;
  const hasFilters = view.filterEntries.length > 0;
  const hasPager = settings.pagerPosition === 'toolbar' && view.footerShown;
  const hasStart = view.pinnedActions.length > 0 || settings.reloadable || settings.searchable;
  const hasGeneralActions = view.generalActions.length > 0;
  const hasMenu = hasColumnMenu(context);

  // Nothing for a bar, or only the column menu, which then is in the header row: no bar.
  if (isColumnMenuInHeader(context) || !(hasStart || hasFilters || hasGeneralActions || hasPager || hasMenu)) {
    return null;
  }

  return (
    <div key="bar" class="data-table__bar">
      <div class="data-table__bar-group" inert={drawerOpen}>
        {view.pinnedActions.length > 0 && (
          <div class="data-table__bar-group" data-part="pinned" inert={view.loading}>
            <ActionList items={view.pinnedActions} invoke={(action) => model.invokeFromToolbar(action)} quiet />
          </div>
        )}
        {view.pinnedActions.length > 0 && (settings.reloadable || settings.searchable) && <Divider />}
        {settings.reloadable && (
          <span inert={view.loading}>
            <IconButton
              icon="refresh"
              tip={text('tableReload', null)}
              busy={view.loading}
              onclick={() => model.reload()}
            />
          </span>
        )}
        {settings.searchable && <SearchField context={context} />}
      </div>
      <span class="data-table__spacer" />
      {hasFilters && <FilterButton context={context} />}
      {hasFilters && view.generalActions.length > 0 && <Divider />}
      {view.generalActions.length > 0 && (
        <div class="data-table__bar-group" data-part="actions" inert={view.loading || drawerOpen}>
          <ActionList
            items={view.generalActions}
            invoke={(action) =>
              model.invokeFromToolbar(action)}
          />
        </div>
      )}
      {hasMenu && (hasFilters || hasGeneralActions) && <Divider />}
      {hasMenu && (
        <span inert={drawerOpen}>
          <ColumnMenu context={context} />
        </span>
      )}
      {hasPager && <Divider />}
      {hasPager && (
        <span inert={view.loading || drawerOpen}>
          <ToolbarPager context={context} />
        </span>
      )}
    </div>
  );
}

function Divider() {
  return <span class="data-table__divider" />;
}

// The search box: what is typed is searched for on Enter; Escape or its clear button removes the search.
function SearchField<Row>({ context }: Props<Row>) {
  const { view, model } = context;

  return (
    <Tag
      of="textField"
      // Named by its label, which is not shown (the placeholder says the same).
      class="data-table__search data-table__unlabeled"
      clearable
      label={view.text('tableSearchPlaceholder', null)}
      placeholder={view.text('tableSearchPlaceholder', null)}
      value={view.searchText}
      oninput={(event: Event) => model.changeSearchText((event.currentTarget as HTMLInputElement).value)}
      onkeydown={(event: KeyboardEvent) => {
        if (event.isComposing) {
          return;
        }

        if (event.key === 'Enter') {
          event.preventDefault();
          model.submitSearch();
        } else if (event.key === 'Escape' && view.searchText !== '') {
          event.preventDefault();
          event.stopPropagation();
          model.clearSearch();
        }
      }}
    >
      <span slot="start" class="data-table__search-icon">
        <Icon name="search" />
      </span>
    </Tag>
  );
}

// The filter button: its label and the number of active filters in a badge; it opens and closes the filter drawer,
// and is pressed while the drawer is open. While filters are active, a small × follows it: it removes all filters at
// once, and closes the drawer.
function FilterButton<Row>({ context }: Props<Row>) {
  const { view, model } = context;
  const { text, drawer } = view;
  const count = Object.keys(view.filters).length;

  return (
    <span class="data-table__filter-button-group">
      <Tag
        of="button"
        class="data-table__filter-button"
        type="button"
        variant="subtle"
        data-active={flag(count > 0)}
        aria-pressed={String(drawer.isOpen)}
        aria-description={count > 0 ? text('tableActiveFilters', { count }) : undefined}
        onclick={() => (drawer.isOpen ? drawer.close() : drawer.open())}
      >
        <Icon name="filterLines" />
        <span>{text('tableFilters', null)}</span>
        {count > 0 && <span class="data-table__badge" aria-hidden="true">{count}</span>}
      </Tag>
      {count > 0 && (
        <IconButton
          icon="close"
          tip={text('tableClearFilters', null)}
          onclick={() => model.clearFilters()}
        />
      )}
    </span>
  );
}

// The selection bar: the number of selected rows (a pill with a ×, which clears the selection), the free space, the
// actions on the selection, and an icon-only button that clears it too (after the actions, the pointer is at the
// end). Only what acts on the selection: no general action, also no pinned one.
function SelectionBar<Row>({ context }: Props<Row>) {
  const { view, model } = context;
  const { text } = view;
  const count = view.selectedRows.length;
  const clear = () => model.selection.clear();

  return (
    <div key="selection" class="data-table__bar" data-mode="selection">
      {/* The whole pill is the button; its name is the action, the count is announced by the status inside. */}
      <button
        type="button"
        class="data-table__selection-pill"
        aria-label={text('tableClearSelection', null)}
        data-tip={text('tableClearSelection', null)}
        inert={view.loading}
        onclick={clear}
      >
        <span role="status">{text('tableSelectedCount', { count })}</span>
        <Icon name="close" />
      </button>
      <span class="data-table__spacer" />
      {view.selectionActions.length > 0 && (
        <div class="data-table__bar-group" data-part="actions" inert={view.loading}>
          <ActionList items={view.selectionActions} invoke={(action) => model.invokeFromToolbar(action)} />
        </div>
      )}
      <Divider />
      <span inert={view.loading}>
        <IconButton icon="deselect" tip={text('tableClearSelection', null)} onclick={clear} />
      </span>
    </div>
  );
}

// One pill per active filter, below the bar, and "Clear all" at the end. A click on a pill opens the filter drawer
// with that filter focused (not while the selection bar is shown: the filter button is not there then), its × removes
// the filter at once. Nothing without an active filter.
function FilterPills<Row>({ context }: Props<Row>) {
  const { view, model } = context;
  const { text } = view;
  const active = view.filterEntries.filter((entry) => view.filters[entry.key] !== undefined);

  if (active.length === 0) {
    return null;
  }

  return (
    <div class="data-table__pills" inert={view.drawer.isOpen}>
      {active.map((entry) => {
        const summary = summaryOf(entry.filter, view.filters[entry.key] ?? null, {
          locale: view.locale,
          text,
          labels: model.filterLabelsOf(entry.key),
        });
        const relation = summary.relation === ':' ? ':' : summary.relation === '' ? '' : ` ${summary.relation}`;

        const content = (
          <>
            <span class="data-table__pill-label">{textOf(entry.label)}{relation}</span>
            <span class="data-table__pill-value">
              {summary.before === true && <span aria-hidden="true">⋯</span>}
              <span data-boxed={flag(summary.boxed === true)}>{summary.value}</span>
              {summary.after === true && <span aria-hidden="true">⋯</span>}
            </span>
            {summary.more !== undefined && <span class="data-table__pill-more">+{summary.more}</span>}
          </>
        );

        return (
          <span key={entry.key} class="data-table__pill" data-filter-pill={entry.key}>
            {view.selectionActive
              ? <span class="data-table__pill-main">{content}</span>
              : (
                <button type="button" class="data-table__pill-main" onclick={() => view.drawer.open(entry.key)}>
                  {content}
                </button>
              )}
            <button
              type="button"
              class="data-table__pill-remove"
              aria-label={text('tableRemoveFilter', null)}
              onclick={() => model.removeFilter(entry.key)}
            >
              <Icon name="close" />
            </button>
          </span>
        );
      })}
      <Tag
        of="button"
        class="data-table__clear-all"
        type="button"
        variant="link"
        size="small"
        onclick={() => model.clearFilters()}
      >
        {text('tableClearAllFilters', null)}
      </Tag>
    </div>
  );
}

/** @jsxRuntime classic */
/** @jsx h */
/** @jsxFrag Fragment */
import type { MenuEntry } from '../../../index.js';
import { Fragment, h } from '../../shared/vdom/vdom.js';
import { textOf } from '../core/headers.js';
import { summaryOf } from '../filters.js';
import { iconImage } from '../icons.js';
import type { ViewContext } from './context.js';
import { ToolbarPager } from './footer.js';
import { ActionList, Content, flag, Icon, IconButton, isPresent, Tag } from './parts.js';

export { Toolbar };

type Props<Row> = { context: ViewContext<Row> };

// The top of the table: the title and the subtitle, then the bar, then the pills of the active filters. While rows
// are selected, the selection bar takes the bar's place, with the same height (nothing below moves).
function Toolbar<Row>({ context }: Props<Row>) {
  const { view, place } = context;
  const title = view.title === undefined ? undefined : typeof view.title === 'function' ? view.title() : view.title;
  const subtitle = view.subtitle === undefined
    ? undefined
    : typeof view.subtitle === 'function'
    ? view.subtitle()
    : view.subtitle;
  const heading = isPresent(title) || isPresent(subtitle);

  return (
    // While a row is edited, the toolbar is blocked too (also the search box and the filter button).
    <div class="data-table__toolbar" inert={view.edit !== undefined} data-blocked={flag(view.edit !== undefined)}>
      {heading && (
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
      )}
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

  if (!hasStart && !hasFilters && view.generalActions.length === 0 && !hasPager && !hasColumnMenu(context)) {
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
      {hasColumnMenu(context) && (hasFilters || view.generalActions.length > 0) && <Divider />}
      {hasColumnMenu(context) && (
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

function Divider({ close = false }: { close?: boolean }) {
  return <span class="data-table__divider" data-close={flag(close)} />;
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

// The column menu is there when it has something to offer: a hideable column, or the layout choice.
function hasColumnMenu<Row>({ view }: ViewContext<Row>): boolean {
  return view.columnToggles.length > 0 || view.layoutChoice !== undefined;
}

// The column menu: the layout choice (unless the app fixes the layout), the column widths, then a checkbox item per
// hideable column.
function ColumnMenu<Row>({ context }: Props<Row>) {
  const { view, model } = context;
  const { text } = view;

  const layouts = [
    { value: 'auto', label: text('tableLayoutAuto', null) },
    { value: 'table', label: text('tableLayoutTable', null) },
    { value: 'cards', label: text('tableLayoutCards', null) },
  ] as const;

  const items: MenuEntry[] = [
    ...(view.layoutChoice === undefined ? [] : [{
      label: text('tableLayout', null),
      items: layouts.map(({ value, label }) => ({
        label,
        kind: 'radio' as const,
        checked: view.layoutChoice === value,
        onSelect: () => model.chooseLayout(value),
      })),
    }]),
    {
      // The column widths are the table's: disabled while the rows are cards.
      items: [{
        label: text('tableOptimizeColumnWidths', null),
        icon: iconImage('fitWidth'),
        disabled: view.cards,
        onSelect: () =>
          model.columns.optimize(
            view.layout.leaves.map(({ column }) => column),
            view.grid.tracks,
            view.grid.leafTrackStart,
          ),
      }, {
        label: text('tableResetColumnWidths', null),
        icon: iconImage('arrowBackUp'),
        disabled: view.cards || !model.columns.hasResized,
        onSelect: () => model.columns.reset(),
      }],
    },
    ...(view.columnToggles.length === 0 ? [] : [{
      label: text('tableColumns', null),
      items: view.columnToggles.map(({ key, label, checked, disabled }) => ({
        label,
        kind: 'checkbox' as const,
        checked,
        disabled,
        onSelect: () => model.columns.toggle(key, !checked),
      })),
    }]),
  ];

  return (
    <Tag
      of="menuButton"
      class="data-table__icon-button data-table__column-menu"
      variant="subtle"
      placement="bottom-end"
      chevronless
      aria-label={text('tableColumns', null)}
      data-tip={text('tableColumns', null)}
      items={items}
    >
      <Icon name="columns" />
    </Tag>
  );
}

// The selection bar: the pinned actions (in the same place), the number of selected rows (a pill with a ×, which
// clears the selection), the free space, the actions on the selection, the general actions (always shown, near
// their place in the bar), and an icon-only button that clears it too (after the actions, the pointer is at the end).
function SelectionBar<Row>({ context }: Props<Row>) {
  const { view, model } = context;
  const { text } = view;
  const count = view.selectedRows.length;
  const clear = () => model.selection.clear();

  return (
    <div key="selection" class="data-table__bar" data-mode="selection">
      {view.pinnedActions.length > 0 && (
        <div class="data-table__bar-group" data-part="pinned" inert={view.loading}>
          <ActionList items={view.pinnedActions} invoke={(action) => model.invokeFromToolbar(action)} quiet />
        </div>
      )}
      {view.pinnedActions.length > 0 && <Divider />}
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
      {/* A closer divider: both are actions, only of another kind. */}
      {view.selectionActions.length > 0 && view.generalActions.length > 0 && <Divider close />}
      {view.generalActions.length > 0 && (
        <div class="data-table__bar-group" data-part="general" inert={view.loading}>
          <ActionList items={view.generalActions} invoke={(action) => model.invokeFromToolbar(action)} />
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

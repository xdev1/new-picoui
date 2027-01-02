/** @jsxRuntime classic */
/** @jsx h */
/** @jsxFrag Fragment */
import { Fragment, h } from '../../shared/vdom/vdom.js';
import type { ViewContext } from './context.js';
import { EditForm } from './edit-form.js';
import { FilterDrawer } from './filter-drawer.js';
import { Footer } from './footer.js';
import { Content, flag, isPresent, Tag } from './parts.js';
import { TableCards } from './table-cards.js';
import { TableHeader } from './table-header.js';
import { TableLines } from './table-lines.js';
import { TableHeading, Toolbar } from './toolbar.js';

export { DataTableView };

type Props<Row> = {
  context: ViewContext<Row>;
  // The id of the theme the stylesheet is scoped to.
};

// The whole data table: the title, the toolbar (with the filter button and the pills), then the rows (a grid with its header
// row, or a list of cards) with the loading bar over them and the footer below, and the filter drawer over both. The
// rows are wrapped in the context menu (the element sets its items for the row or group header clicked).
function DataTableView<Row>({ context }: Props<Row>) {
  const { view } = context;
  const { settings, text } = view;

  return (
    <div
      class="data-table"
      aria-busy={String(view.loading)}
      data-density={settings.density}
      data-selection={view.selection}
      data-selection-appearance={settings.selectionAppearance}
      data-dimmed={flag(view.spinnerVisible)}
      data-editing={flag(view.edit !== undefined)}
      data-cards={flag(view.cards)}
      data-drawer-open={flag(view.drawer.isOpen)}
    >
      <TableHeading context={context} />
      {view.edit !== undefined && (
        <div class="data-table__form-place">
          <EditForm key={view.edit.key} context={context} edit={view.edit} />
        </div>
      )}
      <Toolbar context={context} />
      <div class="data-table__stack">
        <div
          class="data-table__table-area"
          inert={(view.drawer.isOpen && settings.filterPlacement === 'table') || view.edit !== undefined}
        >
          <div class="data-table__scroll-area">
            <Tag of="contextMenu" class="data-table__context-menu">
              <div class="data-table__scroller">
                {view.cards
                  ? (
                    <div role="list" class="data-table__cards">
                      <TableCards context={context} />
                      {view.isEmpty && (
                        <div role="listitem" class="data-table__empty" inert={view.blocked}>
                          <EmptyState context={context} />
                        </div>
                      )}
                      {view.isFirstLoad && (
                        <div role="listitem" class="data-table__empty">
                          <FirstLoad context={context} />
                        </div>
                      )}
                      {view.loadFailed && (
                        <div role="listitem" class="data-table__empty" inert={view.blocked}>
                          <LoadError context={context} />
                        </div>
                      )}
                    </div>
                  )
                  : (
                    <div
                      role="table"
                      class="data-table__grid"
                      style={`grid-template-columns: ${view.grid.tracks.join(' ')};`}
                    >
                      <TableHeader context={context} />
                      <TableLines context={context} />
                      {view.isEmpty && (
                        <div role="row" class="data-table__empty-row" inert={view.blocked}>
                          <div role="cell" class="data-table__empty">
                            <EmptyState context={context} />
                          </div>
                        </div>
                      )}
                      {view.isFirstLoad && (
                        <div role="row" class="data-table__empty-row">
                          <div role="cell" class="data-table__empty">
                            <FirstLoad context={context} />
                          </div>
                        </div>
                      )}
                      {view.loadFailed && (
                        <div role="row" class="data-table__empty-row" inert={view.blocked}>
                          <div role="cell" class="data-table__empty">
                            <LoadError context={context} />
                          </div>
                        </div>
                      )}
                    </div>
                  )}
              </div>
            </Tag>
            {view.spinnerVisible && (
              <div class="data-table__loading" role="progressbar" aria-label={text('tableLoading', null)}>
                <div class="data-table__loading-bar" />
              </div>
            )}
          </div>
          {view.footerShown && settings.pagerPosition !== 'toolbar' && <Footer context={context} />}
        </div>
        {settings.filterPlacement === 'table' && (view.drawer.isOpen || view.drawer.isClosing) && (
          <FilterDrawer key={`drawer-${view.drawer.focusKey ?? ''}`} context={context} />
        )}
      </div>
      {/* What a screen reader hears after a move. */}
      {view.reorderable && <div role="status" class="data-table__live-region">{view.announcement}</div>}
      <div class="data-table__tooltip" popover="manual" role="tooltip" />
      {/* Where the filters' dialog is mounted (`filter-dialog.tsx`): its content is the dialogs', not rendered here. */}
      <div class="data-table__dialogs" />
    </div>
  );
}

// The rows' place before the first load is done: as high as the empty state, its text shown with the loading bar
// (after its delay: a fast load shows none). No icon: the bar above it is what moves.
function FirstLoad<Row>({ context }: { context: ViewContext<Row> }) {
  const { view } = context;

  return (
    <span class="data-table__empty-text" data-waiting={flag(!view.spinnerVisible)}>
      {view.text('tableLoading', null)}
    </span>
  );
}

// The empty state: the app's content, else a text (no entries, no results, no rows for these filters, with a button
// that clears the filters).
function EmptyState<Row>({ context }: { context: ViewContext<Row> }) {
  const { view, model, place } = context;
  const empty = view.empty === undefined ? undefined : typeof view.empty === 'function' ? view.empty() : view.empty;

  if (isPresent(empty)) {
    return <Content content={empty} place={place} />;
  }

  return (
    <>
      <span class="data-table__empty-text">{view.emptyText}</span>
      {Object.keys(view.filters).length > 0 && (
        <Tag
          of="button"
          type="button"
          variant="subtle"
          data-clear-filters=""
          onclick={() => model.clearFilters()}
        >
          {view.text('tableClearFilters', null)}
        </Tag>
      )}
    </>
  );
}

// A failed load, in place of the rows: that it failed (never the error's own text: it is the developer's, in the
// console), and a button that loads again.
function LoadError<Row>({ context }: { context: ViewContext<Row> }) {
  const { view, model } = context;

  return (
    <>
      <span role="alert" class="data-table__load-error">{view.text('tableLoadFailed', null)}</span>
      <Tag of="button" type="button" variant="secondary" data-retry="" onclick={() => model.reload()}>
        {view.text('tableRetry', null)}
      </Tag>
    </>
  );
}

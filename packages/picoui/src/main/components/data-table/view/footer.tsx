/** @jsxRuntime classic */
/** @jsx h */
/** @jsxFrag Fragment */
import type { MenuEntry } from '../../../index.js';
import { Fragment, h } from '../../shared/vdom/vdom.js';
import { pagerSlots } from '../core/pager.js';
import { iconImage } from '../icons.js';
import type { ViewContext } from './context.js';
import { flag, IconButton, Tag } from './parts.js';

export { Footer, ToolbarPager };

type Props<Row> = { context: ViewContext<Row> };

// The bar below the rows: the item range at the start; the pager and the page size ("10 per page") at the end. The
// pager: previous, the page numbers (seven slots, with gaps), next, one row of circles; in a narrow footer "18 of 27"
// in place of the numbers (a container query). The page size at the very end: it does not move while paging; a quiet
// button with a menu of the sizes, which opens above it. The footer shows the rows shown (the last finished load),
// and marks what is loading instead: a ring turns around the clicked page, and in place of the page size's chevron.
function Footer<Row>({ context }: Props<Row>) {
  const { view, model } = context;
  const { text } = view;
  const page = view.shownPage;
  const pageCount = view.shownPageCount;
  // The clicked page's mark shows with the loading bar, after its delay.
  const pendingPage = view.spinnerVisible ? view.pendingPage : undefined;
  // Every slot as wide as the largest page number needs (its digits, `ch` of the tabular figures, and a little room),
  // at least a circle: the pager keeps its width while paging, also with three digits and more.
  const slotWidth = `min-width: max(1.7em, calc(${String(pageCount).length}ch + 0.6em));`;

  return (
    <div class="data-table__footer" inert={view.blocked} data-blocked={flag(view.edit !== undefined)}>
      <div class="data-table__footer-side">
        {view.total > 0 && <span class="data-table__item-range">{itemRangeOf(context)}</span>}
      </div>
      <div class="data-table__footer-side">
        <nav class="data-table__pager">
          <PageArrows context={context} side="previous" />
          <span class="data-table__pager-numbers">
            {pagerSlots(page, pageCount).map((slot, index) =>
              slot === 'gap'
                ? <span key={`gap-${index}`} class="data-table__pager-gap" style={slotWidth} aria-hidden="true">…</span>
                : (
                  <button
                    key={slot}
                    type="button"
                    class="data-table__page"
                    style={slotWidth}
                    aria-label={text('tableGoToPage', { page: slot })}
                    aria-current={slot === page ? 'page' : undefined}
                    data-pending={flag(slot === pendingPage)}
                    onclick={() => model.goToPage(slot)}
                  >
                    {slot}
                  </button>
                )
            )}
          </span>
          <span class="data-table__pager-compact">{text('tablePageOf', { page, pages: pageCount })}</span>
          <PageArrows context={context} side="next" />
        </nav>
        <span class="data-table__divider" />
        <PageSizeMenu
          context={context}
          label={text('tablePerPage', { count: view.pendingPageSize ?? view.shownPageSize })}
          placement="top-end"
        />
      </div>
    </div>
  );
}

// The pager in the toolbar (`pager-position="toolbar"`): the item range, then previous and next. With more than one
// page size the range is the button of the page size menu.
function ToolbarPager<Row>({ context }: Props<Row>) {
  const range = itemRangeOf(context);

  return (
    <div class="data-table__toolbar-pager">
      {context.view.pageSizeOptions.length > 1
        ? <PageSizeMenu context={context} label={range} placement="bottom-end" />
        : <span class="data-table__item-range">{range}</span>}
      <PageArrows context={context} side="previous" />
      <PageArrows context={context} side="next" />
    </div>
  );
}

// "11-20 of 57"; a range of one item without the dash: "1 of 1".
function itemRangeOf<Row>({ view }: ViewContext<Row>): string {
  const from = view.total === 0 ? 0 : (view.shownPage - 1) * view.shownPageSize + 1;
  const to = Math.min(view.shownPage * view.shownPageSize, view.total);

  return from === to
    ? view.text('tableItemSingle', { item: from, total: view.total })
    : view.text('tableItemRange', { from, to, total: view.total });
}

type PageArrowsProps<Row> = Props<Row> & { side: 'previous' | 'next' };

function PageArrows<Row>({ context, side }: PageArrowsProps<Row>) {
  const { view, model } = context;
  const previous = side === 'previous';

  return (
    <IconButton
      icon={previous ? 'chevronLeft' : 'chevronRight'}
      extraClass="data-table__pager-button"
      tip={view.text(previous ? 'tablePreviousPage' : 'tableNextPage', null)}
      disabled={previous ? view.shownPage <= 1 : view.shownPage >= view.shownPageCount}
      onclick={() => model.goToPage(view.shownPage + (previous ? -1 : 1))}
    />
  );
}

type PageSizeMenuProps<Row> = Props<Row> & { label: string; placement: 'top-end' | 'bottom-end' };

// The page size: a menu button with the sizes under the heading "Page size", the current one checked. Labeled by the
// size in the footer ("25 per page"; the menu above it), by the item range in the toolbar's pager. While a new
// size loads, a small turning ring is in the chevron's place (at once: it replaces the chevron as the menu closes).
function PageSizeMenu<Row>({ context, label, placement }: PageSizeMenuProps<Row>) {
  const { view, model } = context;
  const current = view.pendingPageSize ?? view.shownPageSize;

  const items: MenuEntry[] = [{
    label: view.text('tablePageSize', null),
    items: view.pageSizeOptions.map((size) => ({
      label: String(size),
      // The current size has the check (an action item: choosing a size closes the menu).
      ...(size === current ? { icon: iconImage('check') } : {}),
      onSelect: () => {
        if (size !== current) {
          model.changePageSize(size);
        }
      },
    })),
  }];

  return (
    <Tag
      of="menuButton"
      class="data-table__page-size"
      variant="subtle"
      placement={placement}
      chevronless={view.pendingPageSize !== undefined}
      items={items}
    >
      <>
        {label}
        {view.pendingPageSize !== undefined && <span class="data-table__pending-ring" aria-hidden="true" />}
      </>
    </Tag>
  );
}

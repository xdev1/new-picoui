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
// in place of the numbers (a container query). The page size at the very end: it does not move while paging. It shows
// the rows shown (the last finished load), and marks what is loading instead: a ring turns around the clicked page,
// and in place of the page size's chevron.
function Footer<Row>({ context }: Props<Row>) {
  const { view, model } = context;
  const { text } = view;
  const page = view.shownPage;
  const pageCount = view.shownPageCount;
  // The clicked page's mark shows with the loading bar, after its delay.
  const pendingPage = view.spinnerVisible ? view.pendingPage : undefined;
  // Every slot as wide as the largest page number needs (its digits, `ch` of the tabular figures, and a little room),
  // at least a circle: the pager keeps its width while paging, also with three digits and more.
  const slotWidth = `min-width: max(1.5rem, calc(${String(pageCount).length}ch + 0.5rem));`;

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
        <PageSizeSelect context={context} />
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

// The page size of the footer: a subtle select of the sizes ("25 per page"). It shows the size chosen, also while its
// rows still load: then a small turning ring is in its chevron's place.
function PageSizeSelect<Row>({ context }: Props<Row>) {
  const { view, model } = context;
  const { text } = view;
  const pending = view.pendingPageSize !== undefined;

  return (
    <span class="data-table__page-size-box" data-pending={flag(pending)}>
      <Tag
        of="selectField"
        class="data-table__page-size data-table__unlabeled"
        variant="subtle"
        label={text('tablePageSize', null)}
        // Always one of its sizes: no clear button.
        required
        options={view.pageSizeOptions.map((size) => ({
          value: String(size),
          label: text('tablePerPage', { count: size }),
        }))}
        values={[String(view.pendingPageSize ?? view.shownPageSize)]}
        onchange={(event: Event) => {
          const size = Number((event.currentTarget as HTMLInputElement).value);

          if (Number.isInteger(size) && size > 0) {
            model.changePageSize(size);
          }
        }}
      />
      {pending && <span class="data-table__pending-ring" aria-hidden="true" />}
    </span>
  );
}

type PageSizeMenuProps<Row> = Props<Row> & { label: string; placement: 'top-end' | 'bottom-end' };

// The page size of the toolbar's pager: a menu button with the sizes, labeled by the item range. While a new size
// loads, a small turning ring is in the chevron's place (at once: it replaces the chevron as the menu closes).
function PageSizeMenu<Row>({ context, label, placement }: PageSizeMenuProps<Row>) {
  const { view, model } = context;

  const items: MenuEntry[] = [{
    label: view.text('tablePageSize', null),
    items: view.pageSizeOptions.map((size) => ({
      label: String(size),
      // The current size has the check (an action item: choosing a size closes the menu).
      ...(size === (view.pendingPageSize ?? view.shownPageSize) ? { icon: iconImage('check') } : {}),
      onSelect: () => model.changePageSize(size),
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

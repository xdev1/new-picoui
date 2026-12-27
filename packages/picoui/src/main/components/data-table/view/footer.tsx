/** @jsxRuntime classic */
/** @jsx h */
/** @jsxFrag Fragment */
import type { PaginationAppearance, PaginationChangeDetail } from '../../../index.js';
import { h } from '../../shared/vdom/vdom.js';
import type { ViewContext } from './context.js';
import { flag, Tag } from './parts.js';

export { Footer, ToolbarPager };

type Props<Row> = { context: ViewContext<Row> };

// The bar below the rows: this package's pagination, with the item range at the start and the page size ("10 per
// page") at the end. It shows the rows shown (the last finished load), and marks what is loading instead: a ring turns
// around the clicked page, and in place of the page size's chevron.
function Footer<Row>({ context }: Props<Row>) {
  const { view } = context;

  return (
    <div class="data-table__footer" inert={view.blocked} data-blocked={flag(view.edit !== undefined)}>
      <Pagination context={context} appearance="numbers" />
    </div>
  );
}

// The pager in the toolbar (`pager-position="toolbar"`): the item range, then previous and next. With more than one
// page size the range is the button of the page size menu.
function ToolbarPager<Row>({ context }: Props<Row>) {
  return <Pagination context={context} appearance="minimal" />;
}

type PaginationProps<Row> = Props<Row> & { appearance: PaginationAppearance };

// The pagination of the table's pages. The table loads a page before it shows it: the user's choice is canceled and
// loaded, and the pagination gets the page once its rows are there.
function Pagination<Row>({ context, appearance }: PaginationProps<Row>) {
  const { view, model } = context;

  return (
    <Tag
      of="pagination"
      class="data-table__pagination"
      appearance={appearance}
      pageSize={view.shownPageSize}
      total={view.total}
      page={view.shownPage}
      pageSizeOptions={view.pageSizeOptions}
      showRange
      // The clicked page's mark shows with the loading bar, after its delay; the page size's at once.
      loading={(view.spinnerVisible && view.pendingPage !== undefined) || view.pendingPageSize !== undefined}
      onchange={(event: Event) => {
        const { page, pageSize } = (event as CustomEvent<PaginationChangeDetail>).detail;

        event.preventDefault();

        if (pageSize !== view.shownPageSize) {
          model.changePageSize(pageSize);
        } else {
          model.goToPage(page);
        }
      }}
    />
  );
}

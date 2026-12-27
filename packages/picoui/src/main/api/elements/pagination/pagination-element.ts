export type { PaginationAppearance, PaginationChangeDetail, PaginationElement };

/**
 * The pages of a list too long for one: previous, the page numbers, next. Optionally the range of
 * the items shown ("26-50 of 137") and a menu of the page sizes ("25 per page"). The app gives
 * the numbers (`page`, `pageSize`, `total`) and shows the items of the page itself.
 *
 * @tagname ui-pagination
 * @csspart pagination - The whole row.
 * @csspart range - The range of the items shown.
 * @csspart pager - The navigation: previous, the pages, next.
 * @csspart page - A page's button.
 * @csspart page-size - The button of the page sizes' menu.
 * @fires {CustomEvent<PaginationChangeDetail>} change - The user chose another page or another
 *   page size; cancelable. Not canceled, the element sets `page` and `pageSize` itself.
 */
declare class PaginationElement extends HTMLElement {
  /**
   * The page shown, from 1 on.
   *
   * @default 1
   * @attr page
   * @reflect
   */
  page: number;

  /**
   * How many items a page has.
   *
   * @default 25
   * @attr page-size
   * @reflect
   */
  pageSize: number;

  /**
   * How many items there are, on all pages.
   *
   * @default 0
   * @attr total
   * @reflect
   */
  total: number;

  /**
   * The page sizes the user may choose from, in a menu at the end ("25 per page"); none: no menu.
   *
   * @default []
   */
  pageSizeOptions: readonly number[];

  /**
   * The range of the items shown, at the start: "26-50 of 137".
   *
   * @default false
   * @attr show-range
   * @reflect
   */
  showRange: boolean;

  /**
   * How the pages show: `numbers` (a button per page, with gaps; "3 of 6" where the element is
   * narrow), `compact` (always "3 of 6") or `minimal` (only previous and next; with `showRange`
   * and several page sizes the range is the button of their menu).
   *
   * @default 'numbers'
   * @attr appearance
   * @reflect
   */
  appearance: PaginationAppearance;

  /**
   * What the user chose last is being loaded: a ring turns around that page, or in the place of
   * the page sizes' chevron. For an app that cancels `change` and sets `page` once it has the
   * items.
   *
   * @default false
   * @attr loading
   * @reflect
   */
  loading: boolean;

  /**
   * The navigation's name for assistive tech; `''`: "Pagination", in the adapter's language.
   *
   * @default ''
   * @attr label
   * @reflect
   */
  label: string;

  /** How many pages there are: at least one. */
  readonly pageCount: number;
}

/** How a pagination shows its pages. */
type PaginationAppearance = 'numbers' | 'compact' | 'minimal';

/** What the user chose: the page (from 1 on) and the page size. */
type PaginationChangeDetail = {
  page: number;
  pageSize: number;
};

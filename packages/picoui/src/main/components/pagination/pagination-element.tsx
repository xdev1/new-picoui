/** @jsxRuntime classic */
/** @jsx h */
/** @jsxFrag Fragment */
import type * as api from '../../api/elements/pagination/pagination-element.js';
import type { MenuEntry, PaginationAppearance, PaginationChangeDetail } from '../../index.js';
import { ButtonElement } from '../button/button-element.js';
import { MenuButtonElement } from '../menu-button/menu-button-element.js';
import { component, createHost } from '../shared/component.js';
import { createRegistry } from '../shared/registry.js';
import { createLocalizer } from '../shared/texts.js';
import { withTooltip } from '../shared/tooltip.js';
import type { VElement } from '../shared/vdom/types.js';
import { Fragment, h } from '../shared/vdom/vdom.js';
import { TooltipElement } from '../tooltip/tooltip-element.js';
import { pagerSlots } from './slots.js';
import { checkIcon, paginationStyles } from './styles.js';

export { PaginationElement };

const appearances = ['numbers', 'compact', 'minimal'] as const satisfies readonly PaginationAppearance[];

const buttonTag = createRegistry('pagination-button', () => class extends ButtonElement {});
const menuButtonTag = createRegistry('pagination-menu-button', () => class extends MenuButtonElement {});
const tooltipTag = createRegistry('pagination-tooltip', () => class extends TooltipElement {});

// A count of at least `least`.
const wholeFrom = (least: number) => (value: number) => Number.isInteger(value) && value >= least;

/**
 * The pages of a list too long for one: previous, the page numbers, next, and optionally the range of the items shown
 * and a menu of the page sizes. The app gives `page`, `pageSize` and `total`, and shows the page's items itself.
 *
 * The app registers it under a tag of its choice:
 * ```html
 * <app-pagination page="3" page-size="25" total="137" show-range></app-pagination>
 * ```
 */
class PaginationElement extends component({
  props: {
    page: {
      type: Number,
      default: 1,
      check: wholeFrom(1),
      attr: { reflected: true },
    },
    pageSize: {
      type: Number,
      default: 25,
      check: wholeFrom(1),
      attr: { reflected: true },
    },
    total: {
      type: Number,
      default: 0,
      check: wholeFrom(0),
      attr: { reflected: true },
    },
    pageSizeOptions: {
      type: Array,
      default: [] as readonly number[],
      check: (value) => value.every((size) => typeof size === 'number' && wholeFrom(1)(size)),
    },
    showRange: {
      type: Boolean,
      default: false,
      attr: { reflected: true },
    },
    appearance: {
      type: String,
      default: 'numbers' as PaginationAppearance,
      check: (value) => (appearances as readonly string[]).includes(value),
      attr: { reflected: true },
    },
    loading: {
      type: Boolean,
      default: false,
      attr: { reflected: true },
    },
    label: {
      type: String,
      default: '',
      attr: { reflected: true },
    },
  },
  styles: paginationStyles,
  events: {
    change: {
      type: CustomEvent<PaginationChangeDetail>,
    },
  },
}) implements api.PaginationElement {
  readonly #host = createHost(this, () => this.#render());

  // What the user chose last, while the app has not shown it yet (it canceled `change`): what `loading` marks.
  #pending: PaginationChangeDetail | undefined;

  #wasLoading = false;

  get pageCount(): number {
    return Math.max(1, Math.ceil(this.total / this.pageSize));
  }

  // The user's choice: the app's to cancel, else the element's own page and page size from now on.
  #choose(page: number, pageSize: number): void {
    const detail: PaginationChangeDetail = { page, pageSize };

    this.#pending = detail;

    if (this.dispatchEvent(new CustomEvent('change', { detail, cancelable: true }))) {
      this.#pending = undefined;
      this.pageSize = pageSize;
      this.page = page;
    }

    this.#host.requestUpdate();
  }

  // Another page size, on the page that has the first item shown now.
  #resize(pageSize: number): void {
    this.#choose(Math.floor(((this.#shownPage - 1) * this.pageSize) / pageSize) + 1, pageSize);
  }

  // The page shown: a page past the last one (the items became fewer) shows as the last.
  get #shownPage(): number {
    return Math.min(this.page, this.pageCount);
  }

  #render(): VElement {
    const text = createLocalizer(this.#host.i18n);
    const { appearance, pageCount, pageSize, total, loading } = this;
    const page = this.#shownPage;

    // What was chosen is shown, or its load is over: nothing is pending any more.
    if ((this.#wasLoading && !loading) || (this.#pending?.page === this.page && this.#pending.pageSize === pageSize)) {
      this.#pending = undefined;
    }

    this.#wasLoading = loading;

    const pending = loading ? this.#pending : undefined;
    const pendingPage = pending !== undefined && pending.pageSize === pageSize ? pending.page : undefined;
    const pendingSize = pending !== undefined && pending.pageSize !== pageSize ? pending.pageSize : undefined;
    const minimal = appearance === 'minimal';

    // "11-20 of 57"; a range of one item without the dash: "1 of 1".
    const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
    const to = Math.min(page * pageSize, total);
    const range = from === to
      ? text('paginationItem', { item: from, total })
      : text('paginationItemRange', { from, to, total });

    // In a minimal one the range is the button of the page sizes' menu, where there are several to choose from.
    const rangeIsMenu = minimal && this.showRange && this.pageSizeOptions.length > 1;

    // Every slot as wide as the largest page number needs (its digits, `ch` of the tabular figures, and a little
    // room), at least a circle: the pages keep their width while paging, also with three digits and more.
    const slotWidth = `min-width: max(1.7em, calc(${String(pageCount).length}ch + 0.6em));`;

    const arrow = (side: 'previous' | 'next'): VElement => {
      const previous = side === 'previous';
      const name = text(previous ? 'paginationPrevious' : 'paginationNext', null);

      return withTooltip(
        tooltipTag(),
        name,
        h(
          buttonTag(),
          {
            key: side,
            class: 'arrow',
            type: 'button',
            variant: 'subtle',
            'aria-label': name,
            disabled: previous ? page <= 1 : page >= pageCount,
            onclick: () => this.#choose(page + (previous ? -1 : 1), pageSize),
          },
          <span class="icon" data-icon={side} aria-hidden="true" />,
        ),
      );
    };

    const sizeMenu = (label: string, placement: 'top-end' | 'bottom-end'): VElement => {
      const current = pendingSize ?? pageSize;

      const items: MenuEntry[] = [{
        label: text('paginationPageSize', null),
        items: this.pageSizeOptions.map((size) => ({
          label: String(size),
          // The current size has the check (an action item: choosing a size closes the menu).
          ...(size === current ? { icon: checkIcon } : {}),
          onSelect: () => {
            if (size !== current) {
              this.#resize(size);
            }
          },
        })),
      }];

      return h(
        menuButtonTag(),
        {
          class: 'page-size',
          part: 'page-size',
          variant: 'subtle',
          placement,
          chevronless: pendingSize !== undefined,
          items,
        },
        label,
        pendingSize === undefined ? null : <span class="pending-ring" aria-hidden="true" />,
      );
    };

    return (
      <div class="pagination" part="pagination" data-appearance={appearance}>
        {this.showRange && total > 0 && !rangeIsMenu && <span class="range" part="range">{range}</span>}
        <div class="side">
          {rangeIsMenu && sizeMenu(range, 'bottom-end')}
          <nav class="pager" part="pager" aria-label={this.label === '' ? text('paginationLabel', null) : this.label}>
            {arrow('previous')}
            {appearance === 'numbers' && (
              <span class="numbers">
                {pagerSlots(page, pageCount).map((slot, index) =>
                  slot === 'gap'
                    ? <span key={`gap-${index}`} class="gap" style={slotWidth} aria-hidden="true">…</span>
                    : (
                      <button
                        key={slot}
                        type="button"
                        class="page"
                        part="page"
                        style={slotWidth}
                        aria-label={text('paginationGoToPage', { page: slot })}
                        aria-current={slot === page ? 'page' : undefined}
                        data-pending={slot === pendingPage ? '' : undefined}
                        onclick={() => {
                          if (slot !== page) {
                            this.#choose(slot, pageSize);
                          }
                        }}
                      >
                        {slot}
                      </button>
                    )
                )}
              </span>
            )}
            {!minimal && <span class="compact">{text('paginationPageOf', { page, pages: pageCount })}</span>}
            {arrow('next')}
          </nav>
          {!minimal && this.pageSizeOptions.length > 0 && (
            <>
              <span class="divider" />
              {sizeMenu(text('paginationPerPage', { count: pendingSize ?? pageSize }), 'top-end')}
            </>
          )}
        </div>
      </div>
    );
  }
}

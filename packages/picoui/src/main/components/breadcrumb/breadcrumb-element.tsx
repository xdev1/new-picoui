/** @jsxRuntime classic */
/** @jsx h */
/** @jsxFrag Fragment */
import type * as api from '../../api/elements/breadcrumb-element.js';
import type { BreadcrumbItem, BreadcrumbNavigateDetail, I18nAdapter } from '../../index.js';
import { iconOf } from '../nav-tree/parts.js';
import { svgUrl } from '../nav-tree/styles.js';
import { component, createHost } from '../shared/component.js';
import { themedStyles } from '../shared/stylesheet.js';
import { createLocalizer } from '../shared/texts.js';
import type { VElement } from '../shared/vdom/types.js';
import { h } from '../shared/vdom/vdom.js';
import { childItems, syncItems } from './item-channel.js';

export { BreadcrumbElement };

// Tabler's `chevron-right` and `chevron-left` (MIT).
const chevronRight = svgUrl(`<path d='m9 6 6 6-6 6'/>`, '2');
const chevronLeft = svgUrl(`<path d='m15 6-6 6 6 6'/>`, '2');

// One line that never wraps: an entry that does not fit is cut with an ellipsis. The short form (`compact`): the
// entry before the current one as a step back ("‹ Boards", at most 40% of the line) and the current page.
const breadcrumbCss = /* css */ `
  :host {
    display: block;
    min-width: 0;
    font-size: var(--param-large-font-size);
    font-family: var(--param-font-family);
  }

  :host([hidden]) {
    display: none;
  }

  *,
  *::before,
  *::after {
    box-sizing: border-box;
  }

  .list {
    display: flex;
    align-items: center;
    min-width: 0;
    margin: 0;
    padding: 0;
    color: var(--param-muted-text-color);
    list-style: none;
    user-select: none;
  }

  .item {
    display: flex;
    flex: 0 1 auto;
    align-items: center;
    min-width: 0;
  }

  .item + .item::before {
    flex: none;
    width: 1em;
    height: 1em;
    margin-inline: 0.125em;
    background: currentColor;
    content: '';
    mask: ${chevronRight} center / contain no-repeat;
    opacity: 0.6;
  }

  :dir(rtl) .item::before {
    transform: scaleX(-1);
  }

  .crumb {
    display: flex;
    align-items: center;
    gap: 0.35em;
    min-width: 0;
    padding: 0.15em 0.35em;
    border: 0;
    border-radius: var(--param-button-border-radius);
    background: none;
    color: inherit;
    font: inherit;
    font-size: var(--param-small-font-size);
  }

  /* An entry's icon, in its text's color and a bit larger than its text. */
  .icon {
    flex: none;
    width: 1.15em;
    height: 1.15em;
  }

  .label {
    min-width: 0;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  button.crumb {
    cursor: pointer;
  }

  button.crumb:hover {
    background: var(--param-hover-background-color);
    color: var(--param-text-color);
  }

  .crumb:focus-visible {
    outline: 2px solid var(--param-accent-color);
    outline-offset: -2px;
  }

  .crumb[aria-current] {
    color: var(--param-text-color);
    font-weight: 600;
  }

  :host([compact]) {
    .crumb {
      font-size: var(--param-font-size);
    }

    .item:not(:nth-last-child(-n + 2)) {
      display: none;
    }

    .item:nth-last-child(2) {
      max-width: 40%;
    }

    .item:nth-last-child(2)::before {
      flex: none;
      width: 1.125em;
      height: 1.125em;
      margin-inline: 0;
      background: currentColor;
      content: '';
      mask: ${chevronLeft} center / contain no-repeat;
      opacity: 1;
    }

    .item:last-child::before {
      display: none;
    }

    .item:last-child {
      flex: 1;
    }

    .item:nth-last-child(2) + .item {
      margin-inline-start: 0.5em;
    }
  }
`;

/**
 * A breadcrumb: the way to the current page, the pages above it each a step back, the last entry the current page.
 * Its entries are the property `items`, or, while that is empty, its item elements (`BreadcrumbItemElement`, its
 * direct children). An entry may have an icon before its label. The slot `item-<index>` replaces an entry's label (a framework's content: a name that is
 * loaded).
 *
 * It never changes the URL itself: a click on an entry fires the cancelable `navigate` (`BreadcrumbNavigateDetail`,
 * bubbling, composed): a router cancels it and navigates itself; else the `href` is opened by script.
 *
 * The app registers it under a tag of its choice:
 * ```html
 * <app-breadcrumb></app-breadcrumb>
 * ```
 */
class BreadcrumbElement extends component({
  props: {
    items: {
      type: Array,
      default: [] as readonly BreadcrumbItem[],
    },
    label: {
      type: String,
      default: '',
      attr: { reflected: true },
    },
    compact: {
      type: Boolean,
      default: false,
      attr: { reflected: true },
    },
  },
  styles: themedStyles(breadcrumbCss),
  events: {
    navigate: {
      type: CustomEvent<BreadcrumbNavigateDetail>,
    },
  },
  view: ({ items, label }, { i18n }) => breadcrumbView(items, label, i18n),
}) implements api.BreadcrumbElement {
  readonly #host = createHost(this, () => this.#render());

  /** Internal: an item element came, went or changed. */
  [syncItems](): void {
    this.#host.requestUpdate();
  }

  // Buttons, not links (no URL in the browser's status line): fires `navigate`; when nobody canceled it, the page
  // is opened by script.
  #go(href: string): void {
    const detail: BreadcrumbNavigateDetail = { href };

    if (this.dispatchEvent(new CustomEvent('navigate', { detail, bubbles: true, composed: true, cancelable: true }))) {
      window.location.assign(href);
    }
  }

  #render(): VElement {
    const items = this.items.length > 0 ? this.items : childItems(this);

    return breadcrumbView(items, this.label, this.#host.i18n, (href) => this.#go(href));
  }
}

// The breadcrumb's tree: the element's render, and what a server renders of it (without `onGo`: no element there).
function breadcrumbView(
  items: readonly BreadcrumbItem[],
  label: string,
  i18n: I18nAdapter | undefined,
  onGo?: (href: string) => void,
): VElement {
  const text = createLocalizer(i18n);

  return (
    <nav class="breadcrumb" part="breadcrumb" aria-label={label === '' ? text('breadcrumbLabel', null) : label}>
      <ol class="list" part="list">
        {items.map((item, index) => (
          <li class="item" part="item">{crumbOf(item, index, index === items.length - 1, onGo)}</li>
        ))}
      </ol>
    </nav>
  );
}

// An entry: a button; the current page and one without an `href` text. The slot `item-<index>` replaces its label.
function crumbOf(
  { label, href, icon }: BreadcrumbItem,
  index: number,
  current: boolean,
  onGo: ((href: string) => void) | undefined,
): VElement {
  const content = [
    iconOf(icon),
    <span class="label">
      <slot name={`item-${index}`}>{label}</slot>
    </span>,
  ];

  return current || href === undefined
    ? <span class="crumb" part="crumb" aria-current={current ? 'page' : undefined}>{content}</span>
    : (
      <button class="crumb" part="crumb" type="button" onclick={onGo === undefined ? undefined : () => onGo(href)}>
        {content}
      </button>
    );
}

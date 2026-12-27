import type { ThemedStyles } from '../shared/component.js';
import { themedStyles } from '../shared/stylesheet.js';

export { checkIcon, paginationStyles };

// Tabler's `chevron-left`, `chevron-right` and `check` (MIT), each a CSS image drawn as a mask.
const iconOf = (path: string) =>
  `url("data:image/svg+xml,${
    encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="black" stroke-width="2" `
        + `stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg>`,
    )
  }")`;

const checkIcon = iconOf('M5 12l5 5l10 -10');

const paginationCss = /* css */ `
  :host {
    display: block;
    min-width: 0;
    color: var(--ui-muted-text-color);
    font-family: var(--ui-font-family);
    font-size: var(--ui-large-font-size);
    font-variant-numeric: tabular-nums;
    user-select: none;
  }

  /* Only previous and next: as wide as they are, e.g. in a toolbar. */
  :host([appearance='minimal']) {
    display: inline-block;
  }

  :host([hidden]),
  [hidden] {
    display: none;
  }

  /* The row: the range at its start, the pages and the page size at its end. With the pages' numbers it knows its
     own width, to show "3 of 6" in their place where they do not fit; so its width comes from outside. */
  .pagination {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 0.75em;

    &[data-appearance='numbers'] {
      container: pagination / inline-size;
    }

    &[data-appearance='minimal'] {
      display: inline-flex;
      flex-wrap: nowrap;
      gap: 0.25em;
    }
  }

  .side {
    display: flex;
    align-items: center;
    gap: 0.25em;
  }

  .range,
  .compact,
  .gap {
    font-size: var(--ui-font-size);
  }

  .range {
    white-space: nowrap;
  }

  /* The buttons close together, never wrapping. */
  .pager,
  .numbers {
    display: flex;
    flex-wrap: nowrap;
    align-items: center;
    gap: 0.125em;
  }

  /* Previous and next: fully round and small, like the page numbers (one row of circles). A disabled one is only
     faded. */
  .arrow::part(button) {
    box-sizing: border-box;
    width: 1.7em;
    height: 1.7em;
    padding: 0;
    border-radius: 999px;
    justify-content: center;
  }

  .arrow[disabled]::part(button) {
    background-color: transparent;
    opacity: 0.4;
    cursor: not-allowed;
  }

  .icon {
    display: block;
    width: 1.15em;
    height: 1.15em;
    background-color: currentcolor;
    mask: ${iconOf('M15 6l-6 6l6 6')} center / contain no-repeat;

    &[data-icon='next'] {
      mask-image: ${iconOf('M9 6l6 6l-6 6')};
    }

    &:dir(rtl) {
      scale: -1 1;
    }
  }

  /* A page number: a ghost button, a circle for a short number, a pill for a longer one. Its least width is set
     inline: what the largest page number needs. */
  .page {
    position: relative;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    box-sizing: border-box;
    height: 1.7em;
    padding: 0 0.15em;
    border: 0;
    border-radius: 999px;
    background: none;
    color: var(--ui-text-color);
    font: inherit;
    font-size: var(--ui-font-size);
    font-variant-numeric: tabular-nums;
    cursor: pointer;
    transition: background-color 0.1s;

    &:hover {
      background-color: color-mix(in srgb, var(--ui-text-color) 6%, transparent);
    }

    &:active {
      background-color: color-mix(in srgb, var(--ui-text-color) 12%, transparent);
    }

    /* The current page: filled like a primary button, the number bold. It does nothing when clicked, so it has no
       pointer and keeps its look under it. */
    &[aria-current='page'] {
      background-color: var(--ui-accent-color);
      color: var(--ui-accent-text-color);
      font-weight: 600;
      cursor: default;
    }

    /* Its page is being loaded: a thin ring in the accent turns around it, open at the top. A circle (also around a
       wider slot), centered: as high as the button and 2px more on each side. */
    &[data-pending]::after {
      position: absolute;
      top: -2px;
      bottom: -2px;
      left: 50%;
      aspect-ratio: 1;
      translate: -50% 0;
      border: 1.5px solid var(--ui-accent-color);
      border-top-color: transparent;
      border-radius: 999px;
      animation: pagination-spin 0.8s linear infinite;
      content: '';
      pointer-events: none;
    }

    &:focus-visible {
      outline: 2px solid var(--ui-accent-color);
      outline-offset: var(--ui-focus-ring-offset);
    }
  }

  /* The pages left out: a dimmed "…", as wide as a page number. */
  .gap {
    flex: none;
    text-align: center;
  }

  /* "3 of 6", in the numbers' place: always (\`compact\`), or where the numbers do not fit. */
  .compact {
    padding-inline: 0.5em;
    white-space: nowrap;
  }

  [data-appearance='numbers'] .compact {
    display: none;
  }

  @container pagination (width < 28em) {
    [data-appearance='numbers'] .numbers {
      display: none;
    }

    [data-appearance='numbers'] .compact {
      display: inline;
    }
  }

  /* Between the pages and the page size. */
  .divider {
    flex: none;
    align-self: center;
    width: 0;
    height: 0.9em;
    border-inline-start: 1px solid var(--ui-divider-color);
  }

  .page-size {
    font-variant-numeric: tabular-nums;
  }

  /* Its menu of a few numbers: narrower than a menu's least width. */
  .page-size::part(menu) {
    min-width: 7em;
  }

  /* While a new page size loads, in the chevron's place and as large: a thin turning ring, open at the top. */
  .pending-ring {
    display: inline-block;
    flex: none;
    box-sizing: border-box;
    font-size: var(--ui-large-font-size);
    width: 0.9em;
    height: 0.9em;
    margin-inline-start: 0.25em;
    border: 1.5px solid var(--ui-accent-color);
    border-top-color: transparent;
    border-radius: 50%;
    vertical-align: middle;
    animation: pagination-spin 0.8s linear infinite;
  }

  @keyframes pagination-spin {
    to {
      rotate: 1turn;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .page[data-pending]::after,
    .pending-ring {
      animation: none;
    }

    .page {
      transition: none;
    }
  }
`;

const paginationStyles: ThemedStyles = themedStyles(paginationCss);

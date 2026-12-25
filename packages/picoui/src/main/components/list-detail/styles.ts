import { dotsIcon, svgUrl } from '../nav-tree/styles.js';
import type { ThemedStyles } from '../shared/component.js';
import { themedStyles } from '../shared/stylesheet.js';

export { listDetailStyles };

// Tabler's `chevron-left` (MIT).
const backIcon = svgUrl(`<path d='m15 6-6 6 6 6'/>`, '2');

const listDetailCss = /* css */ `
  :host {
    display: flex;
    flex-direction: column;
    min-width: 0;
    min-height: 0;
    color: var(--ui-text-color);
    font-family: var(--ui-font-family);
    font-size: var(--ui-large-font-size);
  }

  :host([hidden]),
  [hidden] {
    display: none;
  }

  *,
  *::before,
  *::after {
    box-sizing: border-box;
  }

  /* The two sides, each as high as the element and scrolling on its own; the columns are set inline (the list's
     width). */
  .layout {
    display: grid;
    flex: 1 1 auto;
    grid-template-rows: minmax(0, 1fr);
    min-height: 0;
  }

  .list {
    display: flex;
    flex-direction: column;
    min-width: 0;
    min-height: 0;
    padding-inline-end: 1em;
    border-inline-end: 1px solid var(--ui-divider-color);
    -webkit-user-select: none;
    user-select: none;
  }

  .detail {
    display: flex;
    flex-direction: column;
    min-width: 0;
    min-height: 0;
    padding-inline-start: 1em;
    overflow: auto;
    overscroll-behavior: none;
    scrollbar-width: thin;
  }

  /* The app may let its content fill the side and scroll itself: its own styles win over this. */
  .detail ::slotted(*) {
    flex: none;
  }

  /* Narrow: one side at a time, across the whole. */
  .layout[data-narrow] {
    grid-template-columns: minmax(0, 1fr);

    & > .list {
      padding-inline-end: 0;
      border-inline-end: 0;
    }

    & > .detail {
      padding-inline-start: 0;
    }

    &[data-shown='list'] > .detail,
    &[data-shown='detail'] > .list {
      display: none;
    }
  }

  .back {
    flex: none;
    align-self: start;
    margin-block-end: 0.75em;
  }

  .back-icon {
    width: 1.15em;
    height: 1.15em;
    margin-inline-start: -0.25em;
    background: currentColor;
    mask: ${backIcon} center / contain no-repeat;
  }

  :host(:dir(rtl)) .back-icon {
    scale: -1 1;
  }

  .top {
    flex: none;
    margin-block-end: 0.75em;
  }

  .scroll {
    position: relative;
    flex: 1 1 auto;
    min-height: 0;
    overflow: auto;
    overscroll-behavior: none;
    scrollbar-width: thin;
  }

  ul {
    display: flex;
    flex-direction: column;
    gap: 1px;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .group-label {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.5em;
    /* As high with an action as without one. */
    min-height: 1.5em;
    padding: 0.5em 0.625em 0;
    color: var(--ui-muted-text-color);
    font-weight: 600;
    line-height: 1.2;

    /* On the text, so the heading is in line with the entries' texts. */
    & > span {
      font-size: var(--ui-small-font-size);
    }
  }

  .group:first-child > .group-label {
    padding-block-start: 0;
  }

  /* A group without entries: its heading alone. */
  .group ul:empty {
    display: none;
  }

  .group-action {
    flex: none;
    margin-inline-end: -0.375em;
  }

  .group-action::part(button) {
    width: 1.5em;
    height: 1.5em;
    min-height: 0;
    padding: 0;
    color: var(--ui-muted-text-color);
    font-size: var(--ui-large-font-size);
  }

  .group-action-icon {
    display: block;
    width: 1em;
    height: 1em;
  }

  .no-items {
    padding: 0.625em;
    color: var(--ui-muted-text-color);
    font-size: var(--ui-font-size);
  }

  .entry {
    display: flex;
    align-items: start;
    gap: 0.625em;
    width: 100%;
    padding: 0.5em 0.625em;
    border: 0;
    border-radius: var(--ui-button-border-radius);
    background: none;
    color: inherit;
    font: inherit;
    text-align: start;
    cursor: pointer;
  }

  /* The ⋯ lies over the entry: the entry keeps its ground meanwhile. */
  .entry:hover,
  .row:hover .entry {
    background: var(--ui-hover-background-color);
  }

  .entry[aria-current='true'],
  .row:hover .entry[aria-current='true'] {
    background: color-mix(in srgb, var(--ui-accent-color) 12%, transparent);
  }

  .entry:focus-visible {
    outline: 2px solid var(--ui-accent-color);
    outline-offset: -2px;
  }

  /* In the middle of the label's line. */
  .icon {
    flex: none;
    width: 1.125em;
    height: 1.125em;
    margin-block-start: calc((var(--ui-font-size) * 1.4 - 1.125em) / 2);
  }

  .texts,
  .content {
    flex: 1 1 auto;
    min-width: 0;
    font-size: var(--ui-font-size);
    line-height: 1.4;
  }

  .line {
    display: flex;
    align-items: baseline;
    gap: 0.5em;
  }

  .label {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .entry[data-marked] .label {
    font-weight: 600;
  }

  .dot {
    flex: none;
    align-self: center;
    width: 0.5em;
    height: 0.5em;
    border-radius: 50%;
    background: var(--ui-accent-color);
  }

  .detail-text {
    flex: none;
    margin-inline-start: auto;
    color: var(--ui-muted-text-color);
    font-size: var(--ui-small-font-size);
  }

  .description {
    display: -webkit-box;
    overflow: hidden;
    color: var(--ui-muted-text-color);
    font-size: var(--ui-small-font-size);
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
  }

  /* Only for assistive tech. */
  .marked-text {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  /* An entry with a menu: its menu button at its end, in a room kept for it; shown on hover, with the focus in the
     row (also while its menu is open), always without hover (a touch screen). */
  .row {
    position: relative;
  }

  .row .entry {
    padding-inline-end: 2.25em;
  }

  .row-menu {
    position: absolute;
    top: 50%;
    inset-inline-end: 0.375em;
    translate: 0 -50%;
    opacity: 0;
    transition: opacity 120ms;
  }

  .row:hover > .row-menu,
  .row:focus-within > .row-menu {
    opacity: 1;
  }

  @media (hover: none) {
    .row-menu {
      opacity: 1;
    }
  }

  .row-menu::part(button) {
    width: 1.5em;
    height: 1.5em;
    min-height: 0;
    padding: 0;
    color: var(--ui-muted-text-color);
    font-size: var(--ui-large-font-size);
  }

  .dots {
    display: block;
    width: 1em;
    height: 1em;
    background: currentColor;
    mask: ${dotsIcon} center / contain no-repeat;
  }
`;

const listDetailStyles: ThemedStyles = themedStyles(listDetailCss);

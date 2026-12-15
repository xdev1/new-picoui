import type { UiTheme } from '../../api/theme.js';
import { themedStyleSheet } from '../shared/stylesheet.js';

export { BADGE_CSS, navTreeStyleSheet, svgUrl };

const svgUrl = (path: string, width: string) =>
  `url("data:image/svg+xml,${
    encodeURIComponent(
      `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='${width}' stroke-linecap='round' stroke-linejoin='round'>${path}</svg>`,
    )
  }")`;

// Tabler's `chevron-right` and `dots` (MIT).
const CHEVRON = svgUrl(`<path d='m9 6 6 6-6 6'/>`, '2.25');
const DOTS = svgUrl(
  `<path d='M4 12a1 1 0 1 0 2 0a1 1 0 1 0-2 0M11 12a1 1 0 1 0 2 0a1 1 0 1 0-2 0M18 12a1 1 0 1 0 2 0a1 1 0 1 0-2 0'/>`,
  '2',
);

// The badges of the navigation elements (the nav tree's rows, the top bar's entries): `badgeOf()` of `parts.tsx`.
const BADGE_CSS = /* css */ `
  /* A badge: at the end of its row or entry. */
  .badge {
    flex: none;
    min-width: 1.125rem;
    height: 1.125rem;
    margin-inline-start: auto;
    padding: 0 0.375rem;
    border-radius: 999px;
    background: var(--param-accent-color);
    color: var(--param-accent-text-color);
    font-size: calc(var(--param-small-font-size) * 0.92);
    font-weight: 600;
    line-height: 1.125rem;
    text-align: center;
    white-space: nowrap;
  }

  .badge[data-tone='neutral'] {
    min-width: 0;
    padding: 0;
    background: none;
    color: var(--param-muted-text-color);
    font-weight: 500;
  }

  .badge[data-tone='danger'] {
    background: var(--param-danger-color);
  }

  .badge[data-tone='warning'] {
    background: light-dark(#b35c00, #ffb35c);
    color: light-dark(#fff, #1a1a1a);
  }

  .badge[data-tone='success'] {
    background: light-dark(#2b8a3e, #69db7c);
    color: light-dark(#fff, #1a1a1a);
  }

  .badge[data-dot] {
    width: 0.5rem;
    min-width: 0.5rem;
    height: 0.5rem;
    padding: 0;
  }

  .badge-label {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

`;

// The nav tree's CSS, in its shadow root. The text color and the font are inherited (the host's); the colors follow the
// theme, so in a dark surface (`color-scheme: dark` on a host with `light-dark()` values) their dark side.
const NAV_TREE_CSS = /* css */ `
  :host {
    display: flex;
    flex-direction: column;
    min-height: 0;
    font-size: var(--param-font-size);
  }

  :host([hidden]) {
    display: none;
  }

  *,
  *::before,
  *::after {
    box-sizing: border-box;
  }

  button {
    color: inherit;
    font: inherit;
  }

  [hidden] {
    display: none;
  }

  /* The fixed parts around the list: the head above it (the headline, the slot "top", the group select), the slot
     "bottom" below it. With a height from the host, only the list scrolls between them; without one, the tree is as
     tall as its content. */
  .layout {
    display: flex;
    flex: 1 1 auto;
    flex-direction: column;
    min-height: 0;
  }

  .head,
  .bottom {
    flex: none;
  }

  /* With a headline: a line below the head, reaching 0.75rem out on both sides (the host's padding) like the list. */
  .head[data-headline] {
    margin: 0 -0.75rem 0.75rem;
    padding-inline: 0.75rem;
    border-bottom: 1px solid var(--param-divider-color);
  }

  .headline {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    min-height: 2rem;
    margin-bottom: 0.75rem;
    padding-inline: 0.5rem;
    font-size: calc(var(--param-font-size) * 1.15);
    font-weight: 600;
  }

  /* The headline's icon: the app's CSS image as a mask in the accent. */
  .headline-icon {
    flex: none;
    width: 1.25rem;
    height: 1.25rem;
    background: var(--param-accent-color);
    mask: center / contain no-repeat;
  }

  /* Its own display would show it. */
  .headline[hidden] {
    display: none;
  }

  .headline-text {
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  .top {
    margin-bottom: 0.75rem;
  }

  .bottom {
    margin-top: 0.75rem;
  }

  /* The scrolling list. Reaching 0.75rem out on both sides (the host's padding), so the active item's mark at the
     start edge and the focus rings are not cut off by its overflow. */
  .scroll {
    flex: 1 1 auto;
    min-height: 0;
    margin-inline: -0.75rem;
    padding-inline: 0.75rem;
    overflow-y: auto;
    overscroll-behavior: none;
    scrollbar-width: thin;
    scrollbar-color: var(--param-divider-color) transparent;
  }

  :focus-visible {
    outline: 2px solid var(--param-accent-color);
    outline-offset: -2px;
  }

  .list {
    display: flex;
    flex-direction: column;
    gap: 1px;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .section + .section,
  .section + .group,
  .group + .section,
  .group + .group {
    margin-top: 0.75rem;
  }

  .section-label {
    margin: 0 0 0.25rem;
    padding: 0 0.625rem;
    color: var(--param-muted-text-color);
    font-size: calc(var(--param-small-font-size) * 0.85);
    font-weight: 600;
    letter-spacing: 0.06em;
    text-transform: uppercase;
  }

  /* A group without a name: a line in place of its heading, none for the first. */
  .section-rule {
    height: 1px;
    margin: 0 0.5rem 0.75rem;
    border: 0;
    background: var(--param-divider-color);
  }

  .section:first-child > .section-rule {
    display: none;
  }

  /* An item; the active one with a mark at the start edge, 0.75rem out. */
  .item {
    position: relative;
    display: flex;
    align-items: center;
    gap: 0.625rem;
    width: 100%;
    min-height: 2.25rem;
    padding: 0.25rem 0.5rem 0.25rem 0.375rem;
    border: 0;
    border-radius: var(--param-button-border-radius);
    background: none;
    color: inherit;
    text-align: start;
    cursor: pointer;
    transition: background-color 120ms, color 120ms;
  }

  /* Under the pointer: its ground, and its text (with its icon) in the accent. */
  .item:hover {
    background: var(--param-hover-background-color);
    color: var(--param-accent-color);
  }

  .item[aria-current='page'] {
    background: color-mix(in srgb, var(--param-accent-color) 11%, transparent);
    color: var(--param-accent-color);
    font-weight: 600;
  }

  .item[aria-current='page']::before {
    position: absolute;
    top: 0.5rem;
    bottom: 0.5rem;
    inset-inline-start: -0.75rem;
    width: 3px;
    border-radius: 0 3px 3px 0;
    background: var(--param-accent-color);
    content: '';
  }

  .item-label {
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  /* A marked item: a dot right after its label, a bit above the middle of the text. */
  .dot {
    flex: none;
    width: 5px;
    height: 5px;
    margin-inline-start: -5px;
    border-radius: 50%;
    background: var(--param-accent-color);
    translate: 0 -4px;
  }

  /* An icon (an item's, a folder's): the app's CSS image as a mask in its row's text color (the active item's: the
     accent). */
  .icon {
    flex: none;
    width: 1.75rem;
    height: 1.75rem;
    background: currentColor;
    mask: center / 1.2em no-repeat;
  }

  .folder-toggle > .icon {
    width: 1.125rem;
    height: 1.125rem;
    mask-size: 1.15em;
  }

  .chevron {
    flex: none;
    width: 1em;
    height: 1em;
    background: currentColor;
    mask: ${CHEVRON} center / contain no-repeat;
    transition: rotate 150ms cubic-bezier(0.2, 0, 0, 1);
  }

  [aria-expanded='true'] > .chevron {
    rotate: 90deg;
  }

  :host(:dir(rtl)) .chevron {
    scale: -1 1;
  }

  /* A collapsible group's heading. */
  .group-toggle {
    display: flex;
    align-items: center;
    gap: 0.375rem;
    width: 100%;
    height: 1.75rem;
    margin-bottom: 2px;
    padding: 0 0.5rem 0 0.375rem;
    border: 0;
    border-radius: var(--param-button-border-radius);
    background: transparent;
    color: var(--param-muted-text-color);
    font-size: calc(var(--param-small-font-size) * 0.85);
    font-weight: 600;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    cursor: pointer;
  }

  .group-toggle:hover {
    background: var(--param-hover-background-color);
    color: inherit;
  }

  .group-toggle > .chevron {
    font-size: var(--param-font-size);
  }

  .group-name,
  .folder-name {
    flex: 1;
    overflow: hidden;
    text-align: start;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  .group-count {
    min-width: 1.375rem;
    padding: 0 0.375rem;
    border-radius: 999px;
    background: var(--param-divider-color);
    letter-spacing: 0;
    text-align: center;
  }

  /* The items of a group or a folder, sliding open and closed: a grid row from 0fr to 1fr, the items fading in. The
     inner box cuts them off while it slides, reaching 0.75rem out on both sides, so the active item's mark and the
     focus rings stay whole. */
  .collapse {
    display: grid;
    grid-template-rows: 0fr;
    opacity: 0;
    transition: grid-template-rows 180ms cubic-bezier(0.2, 0, 0, 1), opacity 180ms cubic-bezier(0.2, 0, 0, 1);
  }

  .collapse[data-open] {
    grid-template-rows: 1fr;
    opacity: 1;
  }

  .collapse-inner {
    min-height: 0;
    margin-inline: -0.75rem;
    padding-inline: 0.75rem;
    overflow: hidden;
  }

  /* A folder: its items indented along a guide line. */
  .folder-toggle {
    display: flex;
    align-items: center;
    gap: 0.375rem;
    width: 100%;
    min-height: 2rem;
    padding: 0 0.5rem 0 0.4375rem;
    border: 0;
    border-radius: var(--param-button-border-radius);
    background: transparent;
    font-weight: 600;
    cursor: pointer;
  }

  .folder-toggle:hover {
    background: var(--param-hover-background-color);
  }

  .folder-toggle > .chevron {
    color: var(--param-muted-text-color);
  }

  .folder-count {
    color: var(--param-muted-text-color);
    font-size: calc(var(--param-small-font-size) * 0.85);
    font-weight: 500;
  }

  .folder-list {
    margin-block: 1px 0.25rem;
    margin-inline-start: 0.875rem;
    padding-inline-start: calc(0.75rem + 1px);
  }

  /* The guide line, a piece per item (over the list's gap to the next one): it ends at the last item's branch. */
  .folder-list > li {
    position: relative;
  }

  .folder-list > li::after {
    position: absolute;
    top: 0;
    bottom: -1px;
    inset-inline-start: calc(-0.75rem - 1px);
    width: 1px;
    background: var(--param-divider-color);
    content: '';
  }

  /* Down to the branch's lower edge: the corner is closed. */
  .folder-list > li:last-child::after {
    bottom: calc(50% - 1px);
  }

  /* A branch from the guide line to each item; none for the active one, which has its mark there. */

  .folder-list > li::before {
    position: absolute;
    top: 50%;
    inset-inline-start: -0.75rem;
    width: 0.625rem;
    height: 1px;
    background: var(--param-divider-color);
    content: '';
  }

  .folder-list > li:has(.item[aria-current='page'])::before {
    content: none;
  }

  /* A folder's items: a bit lower than the items outside one (the density's and a touch screen's heights win). */
  .folder-list .item {
    min-height: 2.125rem;
    padding-block: 0.1875rem;
  }

  /* The active item reaches back over the branch's room, up to the guide line's gap, its label in line with the
     others'. */
  .folder-list .item[aria-current='page'] {
    width: calc(100% + 0.5rem);
    margin-inline-start: -0.5rem;
    padding-inline-start: 0.875rem;
  }

  .folder-list .item[aria-current='page']::before {
    top: 0.375rem;
    bottom: 0.375rem;
    inset-inline-start: -0.3125rem;
  }

  /* The group select, fixed above the list: this package's select field, its label only for assistive tech (a field
     that always has a value: required, without the mark). */
  .group-select {
    flex: none;
    margin-bottom: 0.75rem;
  }

  .group-select::part(label) {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

${BADGE_CSS}
  /* A row with a menu (an item's, a folder's): its menu button (this package's, a ⋯) at its end, over the row's room
     kept for it; shown on hover, with the focus in the row (also while its menu is open), always without hover (a
     touch screen). */
  .row {
    position: relative;
  }

  .row > .item,
  .row > .folder-toggle {
    padding-inline-end: 2rem;
  }

  /* Its button lies over it: the row keeps its hover. */
  .row:hover > :is(.item, .folder-toggle) {
    background: var(--param-hover-background-color);
  }

  .row:hover > .item {
    color: var(--param-accent-color);
  }

  .row-menu {
    position: absolute;
    top: 50%;
    inset-inline-end: 0.25rem;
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
    width: 1.5rem;
    height: 1.5rem;
    min-height: 0;
    padding: 0;
    color: var(--param-muted-text-color);
  }

  .dots {
    display: block;
    width: 1rem;
    height: 1rem;
    background: currentColor;
    mask: ${DOTS} center / contain no-repeat;
  }

  /* The density: the rows and the gaps a bit closer or a bit wider. */
  :host([density='compact']) .item {
    min-height: 2rem;
    padding-block: 0.125rem;
  }

  :host([density='compact']) .folder-toggle {
    min-height: 1.875rem;
  }

  :host([density='compact']) :is(.section, .group) + :is(.section, .group) {
    margin-top: 0.5rem;
  }

  :host([density='comfortable']) .item {
    min-height: 2.5rem;
    padding-block: 0.375rem;
  }

  :host([density='comfortable']) .folder-toggle {
    min-height: 2.125rem;
  }

  :host([density='comfortable']) :is(.section, .group) + :is(.section, .group) {
    margin-top: 1rem;
  }

  /* A touch screen, whatever the density: bigger targets. */
  @media (pointer: coarse) {
    :host .item,
    :host .folder-toggle,
    :host([density]) .item,
    :host([density]) .folder-toggle {
      min-height: 2.75rem;
    }

    .group-toggle {
      height: 2.5rem;
    }

    .row-menu::part(button) {
      width: 2.25rem;
      height: 2.25rem;
    }

    .row > :is(.item, .folder-toggle) {
      padding-inline-end: 2.75rem;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .row-menu,
    .item,
    .chevron,
    .collapse {
      transition: none;
    }
  }
`;

function navTreeStyleSheet(theme: UiTheme): CSSStyleSheet {
  return themedStyleSheet(NAV_TREE_CSS, theme);
}

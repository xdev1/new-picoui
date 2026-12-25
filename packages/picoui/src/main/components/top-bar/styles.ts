import { navTreeBadgeCss, svgUrl } from '../nav-tree/styles.js';
import type { ThemedStyles } from '../shared/component.js';
import { defaultLogoCss } from '../shared/logo.js';
import { themedStyles } from '../shared/stylesheet.js';
import { userHeaderCss } from './user.js';

export { topBarStyles };

// Tabler's `chevron-right` (MIT).
const chevronIcon = svgUrl(`<path d='m9 6 6 6-6 6'/>`, '2.25');

// The top bar's CSS, in its shadow root. Always a dark surface (`color-scheme: dark`): the theme's `light-dark()`
// values give their dark side, also in its menus and in what the app puts into its slots. Its ground is the theme's
// `darkBackgroundColor`.
const topBarCss = /* css */ `
  :host {
    display: block;
    font-size: var(--ui-large-font-size);
    font-family: var(--ui-font-family);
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
    font: inherit;
  }

  [hidden] {
    display: none;
  }

  :focus-visible {
    outline: 2px solid var(--ui-accent-color);
    outline-offset: -2px;
  }

  .bar {
    color-scheme: dark;
    -webkit-user-select: none;
    user-select: none;
  }

  .line {
    display: flex;
    align-items: center;
    gap: 0.25em;
    height: 3em;
    padding: 0 0.625em 0 1em;
    background: var(--ui-dark-background-color);
    color: var(--ui-text-color);
  }

  /* The bar's texts. */
  .subtitle,
  .tab-label,
  .pane-tab-label,
  .pane-item-label,
  .end slot {
    font-size: calc(var(--ui-font-size) * 13 / 14);
  }

  /* The brand: the logo, then the title and the subtitle side by side on one baseline, then a thin divider before
     the entries; the subtitle is cut first when there is no room. */
  .brand {
    display: flex;
    flex: 0 1 auto;
    align-items: center;
    gap: 0.5em;
    min-width: 0;
    max-width: 22.5em;
    margin-inline-end: 0.5em;
    overflow: hidden;
    color: inherit;
  }

  button.brand {
    padding: 0;
    border: 0;
    border-radius: var(--ui-button-border-radius);
    background: none;
    text-align: start;
    cursor: pointer;
  }

  .logo {
    display: grid;
    flex: none;
    place-items: center;
    color: var(--ui-accent-color);
  }

  .logo ::slotted(*),
  .default-logo {
    display: block;
    width: 1.5em;
    height: 1.5em;
  }
${defaultLogoCss}
  .brand-text {
    display: flex;
    align-items: baseline;
    gap: 0.625em;
    min-width: 0;
    padding-inline-end: 1.25em;
    border-inline-end: 1px solid color-mix(in srgb, var(--ui-muted-text-color) 50%, transparent);
  }

  .title,
  .subtitle {
    min-width: 0;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  .title {
    flex: 0 1 auto;
    font-size: calc(var(--ui-font-size) * 15 / 14);
    font-weight: 600;
    letter-spacing: -0.01em;
  }

  .subtitle {
    flex: 0 1000 auto;
    color: var(--ui-muted-text-color);
  }

  /* The entries. Those that do not fit wrap into a second row, which is cut off (counted, and listed in "More"). */
  .entries {
    display: flex;
    flex: 1;
    align-self: stretch;
    min-width: 0;
  }

  .entry-list {
    display: flex;
    flex: 0 1 auto;
    flex-wrap: wrap;
    min-width: 0;
    height: 100%;
    margin: 0;
    padding: 0;
    overflow: hidden;
    list-style: none;
  }

  .entry-list > li {
    display: flex;
    flex: none;
    height: 100%;
  }

  /* What does not fit is listed in "More": not shown, not reachable (it still wraps, so it is counted). */
  .entry-list > li[data-overflowing] {
    visibility: hidden;
  }

  .tab {
    position: relative;
    display: flex;
    flex: none;
    align-items: center;
    gap: 0.375em;
    height: 100%;
    padding: 0 0.75em;
    border: 0;
    background: transparent;
    color: var(--ui-muted-text-color);
    font-weight: 500;
    white-space: nowrap;
    cursor: pointer;
    transition: background-color 120ms, color 120ms;
  }

  .tab:hover,
  .tab[aria-expanded='true'] {
    background: var(--ui-hover-background-color);
    color: var(--ui-text-color);
  }

  /* The line under the chosen entry. */
  .tab::after {
    position: absolute;
    right: 0.5em;
    bottom: 0;
    left: 0.5em;
    height: 2px;
    border-radius: 2px 2px 0 0;
    background: transparent;
    content: '';
  }

  /* The active item and the group that has it: bright, bold, underlined in the accent. */
  .tab[aria-current] {
    color: var(--ui-text-color);
    font-weight: 600;
  }

  .tab[aria-current]::after {
    background: var(--ui-accent-color);
  }

  .icon {
    flex: none;
    width: 0.9em;
    height: 0.9em;
    margin: 0.175em;
    color: var(--ui-accent-color);
  }

  /* An entry's icon: a bit larger than a menu's, in the same box. */
  .tab .icon {
    width: 1em;
    height: 1em;
    margin: 0.125em;
  }

  /* Icons only in a short and plain line: at most four entries, none of them with a menu. Else only the labels:
     many icons and labels side by side, and icons beside chevrons, are hard to read. The entries in "More" count
     too, so the look does not change with the bar's width. */
  .entry-list:has(> li:nth-child(5), .tab[aria-expanded]) .tab .icon {
    display: none;
  }

  .chevron {
    flex: none;
    font-size: calc(var(--ui-font-size) * 13 / 14);
    width: 1em;
    height: 1em;
    background: currentColor;
    mask: ${chevronIcon} center / contain no-repeat;
    rotate: 90deg;
    transition: rotate 150ms cubic-bezier(0.2, 0, 0, 1);
  }

  .tab[aria-expanded='true'] > .chevron {
    rotate: -90deg;
  }

  /* "More": this package's menu button, in the look of an entry. */
  .more {
    display: flex;
    flex: none;
    height: 100%;
  }

  .more::part(button) {
    height: 100%;
    padding: 0 0.9em;
    border-radius: 0;
    color: var(--ui-muted-text-color);
    font-size: calc(var(--ui-font-size) * 13 / 14);
    font-weight: 500;
  }

  .more[data-current]::part(button) {
    color: var(--ui-text-color);
    font-weight: 600;
  }

  /* The end of the line: the app's slot, the actions, the user. */
  .end {
    display: flex;
    flex: none;
    align-items: center;
    gap: 0.25em;
  }

  .action::part(button) {
    width: 2em;
    height: 2em;
    min-height: 0;
    padding: 0;
    color: var(--ui-muted-text-color);
    font-size: var(--ui-large-font-size);
  }

  .action:hover::part(button) {
    color: var(--ui-text-color);
  }

  .action-icon {
    display: block;
    width: 1.25em;
    height: 1.25em;
  }

  .user {
    display: grid;
    flex: none;
    place-items: center;
    margin-inline-start: 0.375em;
  }

  .user::part(button) {
    min-height: 0;
    padding: 0;
    border-radius: 50%;
  }

  /* The menu buttons' popups, in the look of the two-pane menus: the bar's ground, a line on top, square corners,
     the shadow downwards, touching the line (the margin: from the button's bottom to the line's). A submenu beside
     its parent, with a line around it. */
  .more::part(menu),
  .action::part(menu),
  .user::part(menu) {
    margin: 0;
    border: 0;
    border-top: 1px solid var(--ui-divider-color);
    border-radius: 0;
    background-color: var(--ui-dark-background-color);
    box-shadow: 0 12px 32px rgb(0 0 0 / 24%);
  }

  /* Both buttons are 2em of the bar's high (the user's: the avatar and the button's border) in its 3em; the menu has a
     text size of its own. */
  .action::part(menu),
  .user::part(menu) {
    margin-block-start: calc(var(--ui-large-font-size) * 0.5);
  }

  .more::part(submenu),
  .action::part(submenu),
  .user::part(submenu) {
    margin: -6px 4px;
    border: 1px solid var(--ui-divider-color);
  }

  /* The tooltips, on the bar's ground like its menus: a light one (the theme's, on a dark surface) would not show
     below the bar on a light page. */
  .tooltip::part(tooltip) {
    border: 1px solid var(--ui-divider-color);
    background-color: var(--ui-dark-background-color);
    color: var(--ui-text-color);
  }

  .avatar {
    display: grid;
    flex: none;
    place-items: center;
    width: calc(var(--ui-large-font-size) * 2 - 2px);
    height: calc(var(--ui-large-font-size) * 2 - 2px);
    border-radius: 50%;
    object-fit: cover;
    background: color-mix(in srgb, var(--ui-accent-color) 35%, var(--ui-dark-background-color));
    color: #fff;
    font-size: calc(var(--ui-small-font-size) * 0.92);
    font-weight: 650;
    letter-spacing: 0.02em;
  }

  /* A two-pane menu, below its entry (a popover in the top layer, placed by anchor positioning: the entry's start
     edge, the bar's bottom): the bar's ground, a line on top, square corners, the shadow downwards. The folders on
     the left, the items of the shown one on the right; all right panes in one grid cell, so the menu keeps the height
     of the tallest. */
  .pane-menu {
    position: fixed;
    inset: auto;
    top: anchor(bottom);
    left: anchor(left);
    display: flex;
    max-width: calc(100vw - 1em);
    max-height: calc(100dvh - 3em - 3em);
    margin: 0;
    padding: 0;
    overflow: visible;
    border: 0;
    border-top: 1px solid var(--ui-divider-color);
    background: var(--ui-dark-background-color);
    color: var(--ui-text-color);
    color-scheme: dark;
    box-shadow: 0 12px 32px rgb(0 0 0 / 24%);
    position-try-fallbacks: --top-bar-pane-menu-end;
    transition: opacity 150ms, translate 150ms cubic-bezier(0.2, 0, 0, 1);
  }

  @starting-style {
    .pane-menu {
      opacity: 0;
      translate: 0 -4px;
    }
  }

  @position-try --top-bar-pane-menu-end {
    right: anchor(right);
    left: auto;
  }

  .pane-tabs {
    display: flex;
    flex: none;
    flex-direction: column;
    gap: 2px;
    width: 13em;
    padding: 0.375em;
    overflow: auto;
    overscroll-behavior: none;
    border-inline-end: 1px solid var(--ui-divider-color);
  }

  /* A folder: its icon, its name, a chevron; the shown one tinted, the active item's in the accent. */
  .pane-tab {
    display: flex;
    flex: none;
    align-items: center;
    gap: 0.625em;
    min-height: 2.125em;
    padding: 0.25em 0.5em;
    border: 0;
    border-radius: var(--ui-button-border-radius);
    background: transparent;
    color: inherit;
    font-weight: 500;
    text-align: start;
    cursor: pointer;
    transition: background-color 120ms;
  }

  .pane-tab:hover,
  .pane-tab[aria-selected='true'] {
    background: color-mix(in srgb, var(--ui-text-color) 9%, transparent);
  }

  .pane-tab[data-current] {
    color: var(--ui-accent-color);
    font-weight: 600;
  }

  .pane-tab > .chevron {
    margin-inline-start: auto;
    color: var(--ui-muted-text-color);
    font-size: calc(var(--ui-font-size) * 11 / 14);
    rotate: none;
  }

  .pane-tab-label {
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  /* The heading of a section of folders, a line above it (not above the first folders). */
  .pane-section {
    flex: none;
    margin-top: 0.75em;
    padding: 1.25em 0.8em 0.4em;
    overflow: hidden;
    border-top: 1px solid var(--ui-divider-color);
    color: var(--ui-muted-text-color);
    font-size: calc(var(--ui-small-font-size) * 0.85);
    font-weight: 600;
    letter-spacing: 0.06em;
    text-overflow: ellipsis;
    text-transform: uppercase;
    white-space: nowrap;
  }

  .pane-section:first-child {
    margin-top: 0;
    padding-top: 0.6em;
    border-top: 0;
  }

  .pane-stack {
    display: grid;
    width: 20em;
    overflow: auto;
    overscroll-behavior: none;
  }

  .pane {
    grid-area: 1 / 1;
    padding: 0.375em;
  }

  .pane:not([data-shown]) {
    visibility: hidden;
  }

  /* A folder's heading (a menu of one pane). */
  .pane-heading {
    display: flex;
    align-items: center;
    gap: 0.5em;
    margin: 0.375em 0;
    padding: 0 0.5em;
    color: var(--ui-muted-text-color);
    font-size: var(--ui-large-font-size);
    font-weight: 600;
    text-transform: uppercase;
  }

  .pane-heading-label {
    font-size: calc(var(--ui-small-font-size) * 0.85);
    letter-spacing: 0.06em;
  }

  .pane-heading > .icon {
    width: 0.7em;
    height: 0.7em;
    margin: 0.275em;
  }

  .pane-list {
    margin: 0;
    padding: 0;
    list-style: none;
  }

  /* An item: its icon, its label and its description below it (at most two lines); the active one in the accent. */
  .pane-item {
    display: flex;
    align-items: flex-start;
    gap: 0.625em;
    width: 100%;
    padding: 0.5em;
    border: 0;
    border-radius: var(--ui-button-border-radius);
    background: none;
    color: inherit;
    text-align: start;
    cursor: pointer;
    transition: background-color 120ms;
  }

  /* An item's action: an icon button at the item's end, in the room kept for it; always there, dimmed until the
     pointer or the focus is in the row, or it is pressed. */
  .pane-list > li {
    position: relative;
  }

  [data-action] > .pane-item {
    padding-inline-end: 2.5em;
  }

  .item-action {
    position: absolute;
    top: 0.4em;
    inset-inline-end: 0.4em;
    opacity: 0.55;
    transition: opacity 120ms;
  }

  li:hover > .item-action,
  li:focus-within > .item-action,
  .item-action[aria-pressed='true'] {
    opacity: 1;
  }

  .item-action::part(button) {
    width: 1.75em;
    height: 1.75em;
    min-height: 0;
    padding: 0;
    color: var(--ui-muted-text-color);
    font-size: var(--ui-large-font-size);
  }

  .item-action:hover::part(button) {
    color: var(--ui-text-color);
  }

  .item-action[aria-pressed='true']::part(button) {
    background-color: color-mix(in srgb, var(--ui-accent-color) 18%, transparent);
    color: var(--ui-accent-color);
  }

  .item-action-icon {
    display: block;
    width: 1em;
    height: 1em;
  }

  .pane-item:hover {
    background: color-mix(in srgb, var(--ui-text-color) 9%, transparent);
  }

  .pane-item[aria-current='page'] {
    background: color-mix(in srgb, var(--ui-accent-color) 11%, transparent);
  }

  .pane-item[aria-current='page'] .pane-item-label {
    color: var(--ui-accent-color);
    font-weight: 600;
  }

  .pane-item-text {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
  }

  .pane-item-label {
    font-weight: 500;
    line-height: 1.54;
  }

  .pane-item-description {
    display: -webkit-box;
    overflow: hidden;
    color: var(--ui-muted-text-color);
    font-size: calc(var(--ui-small-font-size) * 0.95);
    line-height: 1.35;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
  }

${navTreeBadgeCss}${userHeaderCss}
  .tab > .badge {
    margin-inline-start: 0.2em;
  }

  @media (prefers-reduced-motion: reduce) {
    .tab,
    .chevron,
    .pane-menu,
    .pane-tab,
    .pane-item,
    .item-action {
      transition: none;
    }
  }
`;

const topBarStyles: ThemedStyles = themedStyles(topBarCss);

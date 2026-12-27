import { badgeCss } from '../shared/badge-styles.js';
import type { ThemedStyles } from '../shared/component.js';
import { themedStyles } from '../shared/stylesheet.js';

export { dotsIcon, navTreeBadgeCss, navTreeStyles, svgUrl };

const svgUrl = (path: string, width: string) =>
  `url("data:image/svg+xml,${
    encodeURIComponent(
      `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='${width}' stroke-linecap='round' stroke-linejoin='round'>${path}</svg>`,
    )
  }")`;

// Tabler's `chevron-right` and `dots` (MIT).
const chevronIcon = svgUrl(`<path d='m9 6 6 6-6 6'/>`, '2.25');
const dotsIcon = svgUrl(
  `<path d='M4 12a1 1 0 1 0 2 0a1 1 0 1 0-2 0M11 12a1 1 0 1 0 2 0a1 1 0 1 0-2 0M18 12a1 1 0 1 0 2 0a1 1 0 1 0-2 0'/>`,
  '2',
);

// The badges of the navigation elements (the nav tree's rows, the top bar's entries): `badgeOf()` of `parts.tsx`.
const navTreeBadgeCss = /* css */ `
  ${badgeCss}

  /* A badge: at the end of its row or entry. */
  .badge {
    flex: none;
    min-width: 1.65em;
    height: 1.65em;
    margin-inline-start: auto;
    padding: 0 0.55em;
    font-size: calc(var(--ui-small-font-size) * 0.92);
    line-height: 1.65em;
    text-align: center;
  }

  .badge[data-tone='neutral'] {
    min-width: 0;
    padding: 0;
    background: none;
    color: var(--ui-muted-text-color);
    font-weight: 500;
  }

  .badge[data-dot] {
    width: 0.72em;
    min-width: 0.72em;
    height: 0.72em;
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
const navTreeCss = /* css */ `
  :host {
    display: flex;
    flex-direction: column;
    min-height: 0;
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

  /* With a headline: a line below the head, reaching 0.75em out on both sides (the host's padding) like the list. */
  .head[data-headline] {
    margin: 0 -0.75em 0.75em;
    padding-inline: 0.75em;
    border-bottom: 1px solid var(--ui-divider-color);
  }

  .headline {
    display: flex;
    align-items: center;
    gap: 0.5em;
    min-height: 2em;
    margin-bottom: 0.75em;
    padding-inline: 0.5em;
    font-weight: 600;
  }

  /* The headline's icon, in the accent. */
  .headline-icon {
    flex: none;
    width: 1.25em;
    height: 1.25em;
    color: var(--ui-accent-color);
  }

  /* Its own display would show it. */
  .headline[hidden] {
    display: none;
  }

  .headline-text {
    overflow: hidden;
    font-size: calc(var(--ui-font-size) * 1.15);
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  .top {
    margin-bottom: 0.85em;
    font-size: var(--ui-font-size);
  }

  .bottom {
    margin-top: 0.85em;
    font-size: var(--ui-font-size);
  }

  /* The scrolling list. Reaching 0.75em out on both sides (the host's padding), so the active item's mark at the
     start edge and the focus rings are not cut off by its overflow. */
  .scroll {
    flex: 1 1 auto;
    min-height: 0;
    margin-inline: -0.75em;
    padding-inline: 0.75em;
    overflow-y: auto;
    scrollbar-width: thin;
    scrollbar-color: var(--ui-divider-color) transparent;

    /* Only a list that scrolls keeps the wheel: one as high as its content leaves it to the scroll area around
       the tree, which the browser would not reach through an area with this rule. */
    &[data-scrolls] {
      overscroll-behavior: none;
    }
  }

  :focus-visible {
    outline: 2px solid var(--ui-accent-color);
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
    margin-top: 0.75em;
  }

  .section-label {
    margin: 0 0 0.4em;
    padding: 0 1em;
    color: var(--ui-muted-text-color);
    font-size: calc(var(--ui-small-font-size) * 0.85);
    font-weight: 600;
    letter-spacing: 0.06em;
    text-transform: uppercase;
  }

  /* A group without a name: a line in place of its heading, none for the first. */
  .section-rule {
    height: 0;
    margin: 0 0.5em 0.75em;
    border: 0;
    border-block-start: 1px solid var(--ui-divider-color);
  }

  .section:first-child > .section-rule {
    display: none;
  }

  /* An item; the active one with a mark at the start edge, 0.75em out. */
  .item {
    position: relative;
    display: flex;
    align-items: center;
    gap: 0.625em;
    width: 100%;
    min-height: 2.25em;
    padding: 0.25em 0.5em 0.25em 0.375em;
    border: 0;
    border-radius: var(--ui-button-border-radius);
    background: none;
    color: inherit;
    text-align: start;
    cursor: pointer;
    transition: background-color 120ms, color 120ms;
  }

  /* Under the pointer: its ground, and its text (with its icon) in the accent. */
  .item:hover {
    background: var(--ui-hover-background-color);
    color: var(--ui-accent-color);
  }

  .item[aria-current='page'] {
    background: color-mix(in srgb, var(--ui-accent-color) 11%, transparent);
    color: var(--ui-accent-color);
    font-weight: 600;
  }

  .item[aria-current='page']::before {
    position: absolute;
    top: 0.5em;
    bottom: 0.5em;
    inset-inline-start: -0.75em;
    width: 3px;
    border-radius: 0 3px 3px 0;
    background: var(--ui-accent-color);
    content: '';
  }

  .item-label {
    overflow: hidden;
    font-size: var(--ui-font-size);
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
    background: var(--ui-accent-color);
    translate: 0 -4px;
  }

  /* An icon (an item's, a folder's), in its row's text color (the active item's: the accent). */
  .icon {
    flex: none;
    width: 1.05em;
    height: 1.05em;
    margin: 0.35em;
  }

  .folder-toggle > .icon {
    width: 1em;
    height: 1em;
    margin: 0.0625em;
  }

  /* An item without a folder beside a folder: the room of the folder's chevron before it, and the folder's icon and
     gap, so its icon and its text are in line with the folder's. */
  [data-aligned] .item {
    gap: 0.375em;
    padding-inline-start: calc(0.4375em + var(--ui-font-size) + 0.375em);
  }

  [data-aligned] .item > .icon {
    width: 1em;
    height: 1em;
    margin: 0.0625em;
  }

  .chevron {
    flex: none;
    font-size: var(--ui-font-size);
    width: 1em;
    height: 1em;
    background: currentColor;
    mask: ${chevronIcon} center / contain no-repeat;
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
    gap: 0.375em;
    width: 100%;
    height: 1.75em;
    margin-bottom: 2px;
    padding: 0 0.5em 0 0.375em;
    border: 0;
    border-radius: var(--ui-button-border-radius);
    background: transparent;
    color: var(--ui-muted-text-color);
    font-weight: 600;
    text-transform: uppercase;
    cursor: pointer;
  }

  .group-toggle:hover {
    background: var(--ui-hover-background-color);
    color: inherit;
  }

  .group-name,
  .folder-name {
    flex: 1;
    overflow: hidden;
    text-align: start;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  .group-name,
  .group-count {
    font-size: calc(var(--ui-small-font-size) * 0.85);
    letter-spacing: 0.06em;
  }

  .folder-name {
    font-size: var(--ui-font-size);
  }

  .group-count {
    min-width: 2.15em;
    padding: 0 0.6em;
    border-radius: 999px;
    background: var(--ui-divider-color);
    letter-spacing: 0;
    text-align: center;
  }

  /* The items of a group or a folder, sliding open and closed: a grid row from 0fr to 1fr, the items fading in. The
     inner box cuts them off while it slides, reaching 0.75em out on both sides, so the active item's mark and the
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
    margin-inline: -0.75em;
    padding-inline: 0.75em;
    overflow: hidden;
  }

  /* A folder: its items indented along a guide line. */
  .folder-toggle {
    display: flex;
    align-items: center;
    gap: 0.375em;
    width: 100%;
    min-height: 2em;
    padding: 0 0.5em 0 0.4375em;
    border: 0;
    border-radius: var(--ui-button-border-radius);
    background: transparent;
    font-weight: 600;
    cursor: pointer;
  }

  .folder-toggle:hover {
    background: var(--ui-hover-background-color);
  }

  .folder-toggle > .chevron {
    color: var(--ui-muted-text-color);
  }

  .folder-count {
    color: var(--ui-muted-text-color);
    font-size: calc(var(--ui-small-font-size) * 0.85);
    font-weight: 500;
  }

  /* A level deeper: the guide line below the folder's chevron (0.875em in), its items' icons a bit before the
     folder's text. Their room before them, the branch's: 0.4625em and the chevron's width (the font size). */
  .folder-list {
    margin-block: 1px 0.25em;
    margin-inline-start: 0.875em;
    padding-inline-start: calc(0.4625em + var(--ui-font-size));
  }

  /* The guide line, a piece per item (over the list's gap to the next one): it ends at the last item's branch. */
  .folder-list > li {
    position: relative;
  }

  .folder-list > li::after {
    position: absolute;
    top: 0;
    bottom: -1px;
    inset-inline-start: calc(-0.4625em - var(--ui-font-size));
    width: 0;
    border-inline-start: 1px solid var(--ui-divider-color);
    content: '';
  }

  /* A gap below the folder's chevron. */
  .folder-list > li:first-child::after {
    top: 0.25em;
  }

  /* Down to the branch's lower edge: the corner is closed. */
  .folder-list > li:last-child::after {
    bottom: calc(50% - 1px);
  }

  /* A branch from the guide line to each item; none for the active one, which has its mark there. */

  .folder-list > li::before {
    position: absolute;
    top: 50%;
    inset-inline-start: calc(1px - 0.4625em - var(--ui-font-size));
    width: calc(0.2125em + var(--ui-font-size) - 1px);
    height: 0;
    border-block-start: 1px solid var(--ui-divider-color);
    content: '';
  }

  .folder-list > li:not([data-subfolder]):has(.item[aria-current='page'])::before {
    content: none;
  }

  /* A folder's items: a bit lower than the items outside one (the density's and a touch screen's heights win). */
  .folder-list .item {
    min-height: 2.125em;
    padding-block: 0.1875em;
  }

  /* The active item reaches back over the branch's room, up to the guide line's gap, its label in line with the
     others'. */
  .folder-list .item[aria-current='page'] {
    width: calc(100% + 0.2125em + var(--ui-font-size) - 1px);
    margin-inline-start: calc(0.25em + 1px - 0.4625em - var(--ui-font-size));
    padding-inline-start: calc(0.5875em + var(--ui-font-size) - 1px);
  }

  .folder-list .item[aria-current='page']::before {
    top: 0.375em;
    bottom: 0.375em;
    inset-inline-start: -0.3125em;
  }

  /* A subfolder (a folder in a folder): a row of its folder like an item, its branch at its toggle's middle (not at
     its rows'); as the last row, the guide line ends there. Its items hang on a guide line of their own, below its
     chevron, like a folder's (a folder list too). */
  .folder-list > li[data-subfolder] {
    &::before {
      top: 1em;
    }

    &:last-child::after {
      bottom: calc(100% - 1em - 1px);
    }
  }

  /* The group select, fixed above the list: this package's select field, its label only for assistive tech (a field
     that always has a value: required, without the mark). */
  .group-select {
    flex: none;
    margin-bottom: 0.75em;
  }

  .group-select::part(label) {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

${navTreeBadgeCss}
  /* A row with a menu (an item's, a folder's) or an item's action: its menu button (this package's, a ⋯) and the
     action's button at its end, over the row's room kept for them; the menu button shown on hover, with the focus in the row
     (also while its menu is open), always without hover (a touch screen); the action always there, dimmed until
     then or until it is pressed. */
  .row {
    position: relative;
  }

  .row .item,
  .row > .folder-toggle {
    padding-inline-end: 2em;
  }

  .row[data-menu][data-action] .item {
    padding-inline-end: 3.75em;
  }

  /* Its button lies over it: the row keeps its hover. */
  .row:hover :is(.item, .folder-toggle) {
    background: var(--ui-hover-background-color);
  }

  .row:hover .item {
    color: var(--ui-accent-color);
  }

  .row-menu,
  .item-action {
    position: absolute;
    top: 50%;
    inset-inline-end: 0.25em;
    translate: 0 -50%;
    opacity: 0;
    transition: opacity 120ms;
  }

  .item-action {
    opacity: 0.55;
  }

  .row[data-menu] .item-action {
    inset-inline-end: 2em;
  }

  .row:hover :is(.row-menu, .item-action),
  .row:focus-within :is(.row-menu, .item-action),
  .item-action[aria-pressed='true'] {
    opacity: 1;
  }

  @media (hover: none) {
    .row-menu,
    .item-action {
      opacity: 1;
    }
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

  .row-menu::part(button),
  .item-action::part(button) {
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

  /* The active item without the accent: a gray ground, its text (also under the pointer) and its mark in the text
     color. The grounds are tints, so they show on a gray surface too. */
  :host([selection-appearance='neutral']) {
    & :is(.item, .folder-toggle, .group-toggle):hover,
    & .row:hover :is(.item, .folder-toggle) {
      background: color-mix(in srgb, currentColor 4%, transparent);
    }

    & .item:hover,
    & .row:hover .item {
      color: inherit;
    }

    & .item[aria-current='page'],
    & .row:hover .item[aria-current='page'] {
      background: color-mix(in srgb, currentColor 6%, transparent);
      color: inherit;
    }

    & .item[aria-current='page']::before {
      background: currentColor;
    }
  }

  /* The density: the rows and the gaps a bit closer or a bit wider. */
  :host([density='compact']) .item {
    min-height: 2em;
    padding-block: 0.125em;
  }

  :host([density='compact']) .folder-toggle {
    min-height: 1.875em;
  }

  :host([density='compact']) .folder-list > li[data-subfolder] {
    &::before {
      top: 0.9375em;
    }

    &:last-child::after {
      bottom: calc(100% - 0.9375em - 1px);
    }
  }

  :host([density='compact']) :is(.section, .group) + :is(.section, .group) {
    margin-top: 0.5em;
  }

  :host([density='comfortable']) .item {
    min-height: 2.5em;
    padding-block: 0.375em;
  }

  :host([density='comfortable']) .folder-toggle {
    min-height: 2.125em;
  }

  :host([density='comfortable']) .folder-list > li[data-subfolder] {
    &::before {
      top: 1.0625em;
    }

    &:last-child::after {
      bottom: calc(100% - 1.0625em - 1px);
    }
  }

  :host([density='comfortable']) :is(.section, .group) + :is(.section, .group) {
    margin-top: 1em;
  }

  /* A touch screen, whatever the density: bigger targets. */
  @media (pointer: coarse) {
    :host .item,
    :host .folder-toggle,
    :host([density]) .item,
    :host([density]) .folder-toggle {
      min-height: 2.75em;
    }

    .group-toggle {
      height: 2.5em;
    }

    :host .folder-list > li[data-subfolder],
    :host([density]) .folder-list > li[data-subfolder] {
      &::before {
        top: 1.375em;
      }

      &:last-child::after {
        bottom: calc(100% - 1.375em - 1px);
      }
    }

    .row-menu::part(button),
    .item-action::part(button) {
      width: 2.25em;
      height: 2.25em;
    }

    .row :is(.item, .folder-toggle) {
      padding-inline-end: 2.75em;
    }

    .row[data-menu] .item-action {
      inset-inline-end: 2.75em;
    }

    .row[data-menu][data-action] .item {
      padding-inline-end: 5.25em;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .row-menu,
    .item-action,
    .item,
    .chevron,
    .collapse {
      transition: none;
    }
  }
`;

const navTreeStyles: ThemedStyles = themedStyles(navTreeCss);

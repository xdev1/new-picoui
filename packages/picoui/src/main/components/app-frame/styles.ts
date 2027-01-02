import { svgUrl } from '../nav-tree/styles.js';
import type { ThemedStyles } from '../shared/component.js';
import { themedStyles } from '../shared/stylesheet.js';
import { userHeaderCss } from '../top-bar/user.js';

export { appFrameStyles };

// Tabler's `arrow-left`, `arrow-right` and `layout-grid` (MIT).
const arrowLeftIcon = svgUrl(`<path d='M5 12h14M5 12l6 6M5 12l6-6'/>`, '2');
const arrowRightIcon = svgUrl(`<path d='M5 12h14M13 18l6-6M13 6l6 6'/>`, '2');
const closeIcon = svgUrl(`<path d='M18 6l-12 12M6 6l12 12'/>`, '2');

// Tabler's `chevron-right` (MIT).
const chevronRightIcon = svgUrl(`<path d='m9 6 6 6-6 6'/>`, '2');

// Tabler's `layout-sidebar-left-collapse` and `layout-sidebar-left-expand` (MIT).
const sidebarCollapseIcon = svgUrl(
  `<path d='M4 6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zM9 4v16M15 10l-2 2 2 2'/>`,
  '2',
);

const sidebarExpandIcon = svgUrl(
  `<path d='M4 6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zM9 4v16M14 10l2 2-2 2'/>`,
  '2',
);

const gridIcon = svgUrl(
  `<path d='M4 5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v4a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1zM14 5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v4a1 1 0 0 1-1 1h-4a1 1 0 0 1-1-1zM4 15a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v4a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1zM14 15a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v4a1 1 0 0 1-1 1h-4a1 1 0 0 1-1-1z'/>`,
  '2',
);

// The app frame's CSS, in its shadow root. The header's layout follows the header's own width (container queries):
// narrow (below 56em) the tabs are one menu, below 40em Back and Forward go, and below 37.5em (a phone) the
// header is one row: below the app's start page (`data-crumbs`) the breadcrumb, in its short form, in place of the
// icon and the title, no breadcrumb line. With `nav="tree"` (`data-tree`), a column at the start (`open`, or `rail`)
// beside the header and the content (`.main`).
const appFrameCss = /* css */ `
  :host {
    display: block;
    height: 100%;
    color: var(--ui-text-color);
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


  :focus-visible {
    outline: 2px solid var(--ui-accent-color);
    outline-offset: -2px;
  }

  .frame {
    display: flex;
    height: 100%;
  }

  .main {
    display: flex;
    flex: 1;
    flex-direction: column;
    min-width: 0;
    /* The room at the header's and the content's sides; the column is at the frame's edge. */
    padding-inline: 1em;
  }

  /* The column of nav="tree": the head on the line's height, with the button that opens and closes it, the modules on
     a guide line below it (the nav tree's); a line at its end. Sticky like the header. While it
     opens or closes (its width slides, by script) its parts have their final width, and what is outside is cut off.
     Its width while open is set inline (sidebarWidth and its limits). */
  .side {
    position: sticky;
    top: 0;
    display: flex;
    flex: none;
    flex-direction: column;
    width: 13em;
    overflow: clip;
    max-height: 100vh;
    border-inline-end: 1px solid var(--ui-divider-color);
    background: var(--ui-highlight-background-color);
    -webkit-user-select: none;
    user-select: none;
  }

  .side[data-rail] {
    width: 3em;
  }

  .side[data-rail] > * {
    width: calc(3em - 1px);
  }

  /* The open column's edge: over the column's line, without room of its own; what is grabbed is wider than it (a
     pseudo-element across it). What marks it is a border and an outline, in whole device pixels. */
  .divider-anchor {
    position: relative;
    z-index: 1;
    display: flex;
    flex: none;
    width: 0;
  }

  .divider-handle {
    position: relative;
    width: 0;
    margin-inline-start: -1px;
    border-inline-start: 1px solid transparent;
    cursor: col-resize;
    touch-action: none;
    outline: none;

    &::after {
      content: '';
      position: absolute;
      inset-block: 0;
      inset-inline: -0.25em;
    }

    &:hover,
    &:focus-visible,
    .frame[data-dragging] & {
      border-color: var(--ui-accent-color);
      outline: 1px solid var(--ui-accent-color);
    }
  }

  @media (pointer: coarse) {
    .divider-handle::after {
      inset-inline: calc(-1.375 * var(--ui-large-font-size));
    }
  }

  /* While the edge is dragged, nothing is selected and the content takes no pointer. */
  .frame[data-dragging] :is(.main, .side) {
    pointer-events: none;
    user-select: none;
  }

  /* Whatever lies above others in the app's content is below the opened rail. */
  .frame[data-expanded] .main {
    isolation: isolate;
  }

  .side-head {
    display: flex;
    flex: none;
    align-items: center;
    gap: 0.5em;
    height: 3em;
    padding-inline: 0.75em;
  }

  /* Modules without folders are a plain list, no tree with a root: the icon and the title are its headline, in the look
     of the nav tree's own (the icon in the accent, a line below, a bit wider than the modules' rows), in line with the
     modules' icons and texts. */
  .side:not([data-rail]) .side-head[data-plain] {
    gap: 0.625em;
    margin-bottom: 0.75em;
    padding-inline-start: 1.125em;
    position: relative;

    &::after {
      position: absolute;
      inset: auto 0.5em 0;
      height: 0;
      border-block-start: 1px solid var(--ui-divider-color);
      content: '';
    }

    .tile {
      color: var(--ui-accent-color);
    }

    .tile ::slotted(*) {
      width: 1.25em;
      height: 1.25em;
    }
  }

  /* The title above the subheading, both cut where the column is too narrow. */
  .titles {
    display: flex;
    flex-direction: column;
    min-width: 0;
    line-height: 1.25;
  }

  .subheading {
    overflow: hidden;
    color: var(--ui-muted-text-color);
    font-size: var(--ui-small-font-size);
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  /* The rail has no root: a line below the icon, which continues the header's. */
  .side[data-rail] .side-head {
    justify-content: center;
    padding-inline: 0;
    border-bottom: 1px solid var(--ui-divider-color);
  }

  .side-modules {
    display: flex;
    flex: 1;
    flex-direction: column;
    min-height: 0;
    padding: 0 0.75em 0.5em;
  }

  .side[data-rail] .side-modules {
    padding: 0.5em 0;
  }

  /* The rail opened by its icon: only the modules, over the content; the head and the header's line stay. The part
     slides (its width, by script), what is in it has its final width. */
  .side[data-expanded] {
    z-index: 2;
    overflow: visible;
  }

  .side[data-expanded] .side-modules {
    width: 13em;
    padding-inline: 0.75em;
    overflow: clip;
    border-inline-end: 1px solid var(--ui-divider-color);
    background: var(--ui-highlight-background-color);
    box-shadow: var(--ui-popup-box-shadow);
  }

  .side[data-expanded] .tree {
    width: calc(11.5em - 1px);
  }

  .side[data-rail] .rail {
    width: calc(3em - 1px);
  }

  .tree {
    flex: 1;
    min-height: 0;
  }

  /* The button that collapses the column, at the end of its top line; in the rail, which it expands, in the middle. */
  .collapse-place {
    display: flex;
    flex: none;
    margin-inline-start: auto;
  }

  .side[data-rail] .collapse-place {
    margin-inline-start: 0;
  }

  .side:not([data-rail]) .side-head:has(.collapse-place) {
    padding-inline-end: 0.5em;
  }

  .collapse::part(base) {
    width: 2em;
    height: 2em;
    min-height: 0;
    padding: 0;
    color: var(--ui-muted-text-color);
    font-size: var(--ui-large-font-size);
  }

  .collapse-icon {
    display: block;
    width: 1.125em;
    height: 1.125em;
    background: currentColor;
    mask: ${sidebarCollapseIcon} center / contain no-repeat;
  }

  .collapse-icon[data-collapsed] {
    mask-image: ${sidebarExpandIcon};
  }

  :dir(rtl) .collapse-icon {
    transform: scaleX(-1);
  }

${userHeaderCss}
  /* Not on the top bar's dark ground: the avatar on a light tint of the accent, as it is on a page. */
  .account .avatar::part(base),
  .user-header .avatar::part(base) {
    background: color-mix(in srgb, var(--ui-accent-color) 14%, var(--ui-background-color));
    color: var(--ui-accent-color);
  }

  /* The signed-in user at the column's foot: in the rail, as in the header's line, only the avatar. */
  .side-user {
    display: flex;
    flex: none;
    justify-content: center;
    border-top: 1px solid var(--ui-divider-color);
  }

  /* Beside the rail the user's menu ends a bit above its button. */
  .account[data-place='rail']::part(menu) {
    margin-block-end: 0.5em;
  }

  .header-user {
    display: flex;
    flex: none;
  }

  .account {
    display: flex;
    align-items: center;
    min-width: 0;
  }

  .account[data-place='foot'] {
    flex: 1;
  }

  .side-user > .tooltip {
    flex: 1;
    min-width: 0;
  }

  .side-user > .tooltip > .account {
    justify-content: center;
  }

  .account[data-place='foot']::part(base) {
    justify-content: flex-start;
    gap: 0.625em;
    width: 100%;
    height: auto;
    padding: 0.375em 0.5em;
    border-radius: 0;
  }

  .account:not([data-place='foot'])::part(base) {
    width: 2.25em;
    height: 2.25em;
    min-width: 0;
    min-height: 0;
    padding: 0;
  }

  /* At the button's end, pointing where the menu opens: up, and down while it is open. */
  .account[data-place='foot']::part(chevron) {
    margin-inline: auto 0;
    color: var(--ui-muted-text-color);
    rotate: 180deg;
  }

  span.account[data-place='foot'] {
    gap: 0.625em;
    padding: 0.375em 0.5em;
  }

  .account-text {
    display: flex;
    flex-direction: column;
    min-width: 0;
    line-height: 1.25;
    text-align: start;
  }

  .account-name,
  .account-detail {
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  .account-name {
    font-size: var(--ui-font-size);
  }

  .account-detail {
    color: var(--ui-muted-text-color);
    font-size: var(--ui-small-font-size);
    font-weight: 400;
  }

  /* The rail: a module its icon, in a square button; the current one (and the folder that has it) in
     the accent, like the active item of the nav tree. */
  .rail {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.25em;
    margin: 0;
    padding: 0;
    overflow: auto;
    overscroll-behavior: none;
    list-style: none;
  }

  .rail > li {
    display: flex;
  }

  .rail-item,
  .rail-home,
  .rail-toggle,
  .rail-folder::part(base) {
    /* No grid: the line of text in the package's button would be a row of it, above the icon. */
    display: flex;
    align-items: center;
    justify-content: center;
    width: 2.25em;
    height: 2.25em;
    min-height: 0;
    padding: 0;
    border: 0;
    border-radius: var(--ui-button-border-radius);
    background: transparent;
    color: var(--ui-muted-text-color);
    font-size: var(--ui-large-font-size);
    cursor: pointer;
  }

  .rail-item:hover,
  .rail-home:hover,
  .rail-toggle:hover,
  .rail-folder:hover::part(base) {
    background: color-mix(in srgb, var(--ui-text-color) 4%, transparent);
    color: var(--ui-text-color);
  }

  .rail-item[aria-current],
  .rail-folder[data-current]::part(base) {
    background: color-mix(in srgb, var(--ui-accent-color) 11%, transparent);
    color: var(--ui-accent-color);
  }

  :is(.rail, .side-head) .icon {
    width: 1.25em;
    height: 1.25em;
  }

  /* Three lines on top of the rail, which opens it. */
  .side-head .rail-toggle {
    flex: none;
    color: inherit;
  }

  /* Three lines (the sizes of Tabler's menu-2), drawn as elements: opened, the outer two turn into an ×. */
  .menu-icon {
    display: grid;
    place-items: center;
    width: 1.25em;
    height: 1.25em;
  }

  .menu-icon-lines,
  .menu-icon-lines::before,
  .menu-icon-lines::after {
    width: 0.85em;
    height: 0.1em;
    border-radius: 0.05em;
    background: currentColor;
    transition: transform 180ms cubic-bezier(0.2, 0, 0, 1), background-color 180ms;
  }

  .menu-icon-lines {
    position: relative;
  }

  .menu-icon-lines::before,
  .menu-icon-lines::after {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
  }

  .menu-icon-lines::before {
    transform: translateY(-0.3125em);
  }

  .menu-icon-lines::after {
    transform: translateY(0.3125em);
  }

  .rail-toggle[aria-expanded='true'] .menu-icon-lines {
    background: transparent;
  }

  .rail-toggle[aria-expanded='true'] .menu-icon-lines::before {
    transform: rotate(45deg);
  }

  .rail-toggle[aria-expanded='true'] .menu-icon-lines::after {
    transform: rotate(-45deg);
  }

  @media (prefers-reduced-motion: reduce) {
    .menu-icon-lines,
    .menu-icon-lines::before,
    .menu-icon-lines::after {
      transition: none;
    }
  }

  .rail-initials {
    display: grid;
    place-items: center;
    width: 1.75em;
    height: 1.75em;
    border: 1px solid currentColor;
    border-radius: var(--ui-button-border-radius);
    font-size: var(--ui-small-font-size);
    font-weight: 600;
  }

  /* Sticky: in a frame as high as its content (a page that scrolls) the header stays on top. */
  .header {
    position: sticky;
    top: 0;
    z-index: 1;
    flex: none;
    background: var(--ui-background-color);
    container: app-frame-header / inline-size;
    -webkit-user-select: none;
    user-select: none;
  }

  .line {
    display: flex;
    align-items: center;
    gap: 0.5em;
    height: 3em;
    border-bottom: 1px solid var(--ui-divider-color);
  }

  /* Beside the column: the line below it as near to the edges as the one below the column's headline. */
  .frame[data-tree] .line {
    margin-inline: -0.5em;
    padding-inline: 0.5em;
  }

  /* The app's icon, in the accent. */
  .tile {
    display: grid;
    flex: none;
    place-items: center;
    color: var(--ui-accent-color);
  }

  /* In the column of nav="tree" (also its rail): in the text color, its box as wide as a row's icon and its room. */
  .side .tile {
    width: 1.75em;
    height: 1.75em;
    border-radius: var(--ui-button-border-radius);
    color: inherit;
  }

  .tile[hidden] {
    display: none;
  }

  .tile ::slotted(*) {
    display: block;
    width: 1.375em;
    height: 1.375em;
  }

  .side .tile ::slotted(*) {
    width: 1.125em;
    height: 1.125em;
  }

  .title {
    flex: 0 1 auto;
    min-width: 0;
    margin: 0;
    overflow: hidden;
    font-size: var(--ui-large-font-size);
    font-weight: 600;
    letter-spacing: -0.01em;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  /* Beside the rail: the title in the line, before the breadcrumb, which gives way first. */
  .frame[data-tree='rail'] .line > .title {
    flex: none;
    max-width: 50%;
  }

  .divider {
    flex: none;
    width: 0;
    height: 1.25em;
    margin-inline: 0.25em;
    border-inline-start: 1px solid var(--ui-divider-color);
  }

  /* The title as the way home, before the breadcrumb: the breadcrumb's separator after it. */
  .separator {
    flex: none;
    width: 0.875em;
    height: 0.875em;
    margin-inline: -0.125em -0.25em;
    background: currentColor;
    mask: ${chevronRightIcon} center / contain no-repeat;
    opacity: 0.6;
  }

  :dir(rtl) .separator {
    transform: scaleX(-1);
  }

  /* As a button: its padding reaches out, so its text stays in line with the content. */
  .title:has(> .home) {
    margin-inline-start: -0.375em;
  }

  .home {
    display: block;
    max-width: 100%;
    padding: 0.15em 0.375em;
    border: 0;
    border-radius: var(--ui-button-border-radius);
    background: none;
    color: inherit;
    font: inherit;
    letter-spacing: inherit;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
    cursor: pointer;
  }

  .home:hover {
    background: var(--ui-hover-background-color);
  }

  .icon-slot[hidden] {
    display: none;
  }

  .switcher {
    display: flex;
    min-width: 0;
  }

  .switcher::part(base) {
    padding-inline: 0.375em;
    color: inherit;
    font-size: inherit;
    font-weight: inherit;
  }

  .tab-label,
  .end slot {
    font-size: var(--ui-font-size);
  }

  /* The modules: pills, or one menu in a narrow header. */
  .modules {
    display: flex;
    flex: 0 1 auto;
    min-width: 0;
    margin-inline-start: 0.75em;
  }

  .tabs {
    display: flex;
    gap: 0.125em;
    min-width: 0;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .tabs > li {
    display: flex;
    flex: none;
  }

  .tab,
  .tab-folder::part(base) {
    position: relative;
    display: flex;
    align-items: center;
    gap: 0.375em;
    min-height: 0;
    padding: 0.375em 0.625em;
    border: 0;
    border-radius: var(--ui-button-border-radius);
    background: transparent;
    color: var(--ui-muted-text-color);
    font-size: inherit;
    font-weight: 500;
    white-space: nowrap;
    cursor: pointer;
  }

  .tab-folder {
    display: flex;
  }

  .tab-folder::part(chevron) {
    font-size: var(--ui-font-size);
  }

  .tab:hover,
  .tab-folder:hover::part(base) {
    background: var(--ui-hover-background-color);
    color: var(--ui-text-color);
  }

  /* The current module, and the folder that has it: in the accent, on a light ground of it. No line below it: the
     tabs of the app's page may be right below the header. */
  .tab[aria-current],
  .tab-folder[data-current]::part(base) {
    background: color-mix(in srgb, var(--ui-accent-color) 11%, transparent);
    color: var(--ui-accent-color);
  }

  .icon {
    flex: none;
    width: 1.125em;
    height: 1.125em;
  }

  .modules-menu {
    display: none;
    align-self: center;
    min-width: 0;
  }

  .modules-menu::part(base) {
    gap: 0.45em;
    font-weight: 600;
  }

  .modules-icon {
    display: none;
    font-size: var(--ui-large-font-size);
    width: 1.25em;
    height: 1.25em;
    background: currentColor;
    mask: ${gridIcon} center / contain no-repeat;
  }

  .modules-label {
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  .gap {
    flex: 1;
  }

  .end {
    display: flex;
    flex: none;
    align-items: center;
    gap: 0.25em;
  }

  .steps {
    display: flex;
    flex: none;
  }

  .step::part(base) {
    width: 2em;
    height: 2em;
    min-height: 0;
    padding: 0;
    color: var(--ui-muted-text-color);
    font-size: var(--ui-large-font-size);
  }

  .step-icon {
    display: block;
    width: 1.125em;
    height: 1.125em;
    background: currentColor;
    mask: ${arrowLeftIcon} center / contain no-repeat;
  }

  .step-icon[data-direction='forward'] {
    mask-image: ${arrowRightIcon};
  }

  .step-icon[data-direction='close'] {
    mask-image: ${closeIcon};
  }

  :dir(rtl) .step-icon {
    transform: scaleX(-1);
  }

  /* The close button, the line's last. */
  .close {
    flex: none;
  }

  /* The breadcrumb, below the line; with nav="tree" in it, first. */
  .crumbs {
    padding-top: 0.5em;
  }

  .frame[data-tree] .crumbs {
    flex: 0 1 auto;
    min-width: 0;
    padding-top: 0;
  }

  /* The app's content: below the header, filling the rest; each child grows and scrolls itself. */
  .content {
    display: flex;
    flex: 1;
    flex-direction: column;
    min-height: 0;
    padding-top: 1em;
  }

  ::slotted(*) {
    flex: 1;
    min-height: 0;
  }

  .tile ::slotted(*),
  .end ::slotted(*) {
    flex: none;
  }

  @container app-frame-header (width < 56em) {
    .tabs {
      display: none;
    }

    .modules-menu {
      display: flex;
    }
  }

  @container app-frame-header (width < 40em) {
    .steps,
    .close-divider {
      display: none;
    }
  }

  /* A phone: one row. */
  @container app-frame-header (width < 37.5em) {
    .bar {
      display: flex;
      align-items: center;
      gap: 0.25em;
      height: 3em;
      border-bottom: 1px solid var(--ui-divider-color);
    }

    .line {
      display: contents;
    }

    .modules {
      align-self: center;
      margin-inline-start: 0;
    }

    .modules-icon {
      display: block;
    }

    .modules-label,
    .modules-menu::part(chevron) {
      display: none;
    }

    .modules-menu::part(base) {
      width: 2.6em;
      height: 2.6em;
      padding: 0;
    }

    /* The app's start page: the icon and the title. */
    .crumbs {
      display: none;
    }

    /* Below it: the breadcrumb, short ("‹ Boards" and the current page), in their place. */
    .header[data-crumbs] :is(.tile, .title, .gap) {
      display: none;
    }

    .header[data-crumbs] .crumbs {
      display: block;
      flex: 1;
      order: -1;
      padding-top: 0;
    }
  }
`;

const appFrameStyles: ThemedStyles = themedStyles(appFrameCss);

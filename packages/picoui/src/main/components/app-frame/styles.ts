import { svgUrl } from '../nav-tree/styles.js';
import type { ThemedStyles } from '../shared/component.js';
import { themedStyles } from '../shared/stylesheet.js';

export { appFrameStyles };

// Tabler's `chevron-right`, `chevron-left`, `arrow-left`, `arrow-right` and `layout-grid` (MIT).
const CHEVRON_RIGHT = svgUrl(`<path d='m9 6 6 6-6 6'/>`, '2');
const CHEVRON_LEFT = svgUrl(`<path d='m15 6-6 6 6 6'/>`, '2');
const ARROW_LEFT = svgUrl(`<path d='M5 12h14M5 12l6 6M5 12l6-6'/>`, '2');
const ARROW_RIGHT = svgUrl(`<path d='M5 12h14M13 18l6-6M13 6l6 6'/>`, '2');

const GRID = svgUrl(
  `<path d='M4 5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v4a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1zM14 5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v4a1 1 0 0 1-1 1h-4a1 1 0 0 1-1-1zM4 15a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v4a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1zM14 15a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v4a1 1 0 0 1-1 1h-4a1 1 0 0 1-1-1z'/>`,
  '2',
);

// The app frame's CSS, in its shadow root. The header's layout follows the header's own width (container queries):
// narrow (below 56em) the tabs are one menu, below 40em Back and Forward go, and below 37.5em (a phone) the
// header is one row: below the app's start page (`data-crumbs`) the crumb before the current one and the current
// page in place of the icon and the title, no breadcrumb line.
const APP_FRAME_CSS = /* css */ `
  :host {
    display: block;
    height: 100%;
    color: var(--param-text-color);
    font-size: var(--param-large-font-size);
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
    outline: 2px solid var(--param-accent-color);
    outline-offset: -2px;
  }

  .frame {
    display: flex;
    flex-direction: column;
    height: 100%;
  }

  /* Sticky: in a frame as high as its content (a page that scrolls) the header stays on top. */
  .header {
    position: sticky;
    top: 0;
    z-index: 1;
    flex: none;
    background: var(--param-background-color);
    container: app-frame-header / inline-size;
    -webkit-user-select: none;
    user-select: none;
  }

  .line {
    display: flex;
    align-items: center;
    gap: 0.5em;
    height: 3em;
    border-bottom: 1px solid var(--param-divider-color);
  }

  /* The app's icon, in the accent. */
  .tile {
    display: grid;
    flex: none;
    place-items: center;
    color: var(--param-accent-color);
  }

  .tile[hidden] {
    display: none;
  }

  .tile ::slotted(*) {
    display: block;
    width: 1.5em;
    height: 1.5em;
  }

  .title {
    flex: 0 1 auto;
    min-width: 0;
    margin: 0;
    overflow: hidden;
    font-size: var(--param-large-font-size);
    font-weight: 600;
    letter-spacing: -0.01em;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  .switcher {
    display: flex;
    min-width: 0;
  }

  .switcher::part(button) {
    padding-inline: 0.375em;
    color: inherit;
    font-size: inherit;
    font-weight: inherit;
  }

  .tab-label,
  .end slot {
    font-size: var(--param-font-size);
  }

  /* The modules: tabs, or one menu in a narrow header. */
  .modules {
    display: flex;
    flex: 0 1 auto;
    align-self: stretch;
    min-width: 0;
    margin-inline-start: 0.75em;
  }

  .tabs {
    display: flex;
    min-width: 0;
    height: 100%;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .tabs > li {
    display: flex;
    flex: none;
  }

  .tab,
  .tab-folder::part(button) {
    position: relative;
    display: flex;
    align-items: center;
    gap: 0.375em;
    height: 100%;
    min-height: 0;
    padding: 0 0.75em;
    border: 0;
    border-radius: 0;
    background: transparent;
    color: var(--param-muted-text-color);
    font-size: inherit;
    font-weight: 500;
    white-space: nowrap;
    cursor: pointer;
  }

  .tab-folder {
    display: flex;
  }

  .tab-folder::part(chevron) {
    font-size: var(--param-font-size);
  }

  .tab:hover,
  .tab-folder:hover::part(button) {
    background: var(--param-hover-background-color);
    color: var(--param-text-color);
  }

  /* The current module, and the folder that has it: in the accent, with a line on the header's line. */
  .tab[aria-current],
  .tab-folder[data-current]::part(button) {
    color: var(--param-accent-color);
    font-weight: 600;
    box-shadow: inset 0 -2px var(--param-accent-color);
  }

  .icon {
    flex: none;
    width: 1.125em;
    height: 1.125em;
    background: currentColor;
    mask: center / contain no-repeat;
  }

  .modules-menu {
    display: none;
    align-self: center;
    min-width: 0;
  }

  .modules-menu::part(button) {
    gap: 0.45em;
    font-weight: 600;
  }

  .modules-icon {
    display: none;
    font-size: var(--param-large-font-size);
    width: 1.25em;
    height: 1.25em;
    background: currentColor;
    mask: ${GRID} center / contain no-repeat;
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

  .step::part(button) {
    width: 2em;
    height: 2em;
    min-height: 0;
    padding: 0;
    color: var(--param-muted-text-color);
    font-size: var(--param-large-font-size);
  }

  .step-icon {
    display: block;
    width: 1.125em;
    height: 1.125em;
    background: currentColor;
    mask: ${ARROW_LEFT} center / contain no-repeat;
  }

  .step-icon[data-direction='forward'] {
    mask-image: ${ARROW_RIGHT};
  }

  :dir(rtl) .step-icon,
  :dir(rtl) .crumbs li + li::before {
    transform: scaleX(-1);
  }

  /* The breadcrumb, below the line. */
  .crumbs ol {
    display: flex;
    align-items: center;
    min-width: 0;
    margin: 0;
    padding: 0.5em 0 0;
    color: var(--param-muted-text-color);
    list-style: none;
  }

  .crumbs li {
    display: flex;
    flex: 0 1 auto;
    align-items: center;
    min-width: 0;
  }

  .crumbs li + li::before {
    flex: none;
    width: 1em;
    height: 1em;
    margin-inline: 0.125em;
    background: currentColor;
    content: '';
    mask: ${CHEVRON_RIGHT} center / contain no-repeat;
    opacity: 0.6;
  }

  .crumb {
    min-width: 0;
    padding: 0.15em 0.35em;
    overflow: hidden;
    border: 0;
    border-radius: var(--param-button-border-radius);
    background: none;
    color: inherit;
    font-size: var(--param-small-font-size);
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

  .crumb[aria-current] {
    color: var(--param-text-color);
    font-weight: 600;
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
  .end ::slotted(*),
  .crumb ::slotted(*) {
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
    .steps {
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
      border-bottom: 1px solid var(--param-divider-color);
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

    .modules-menu::part(button) {
      width: 2.6em;
      height: 2.6em;
      padding: 0;
    }

    /* The app's start page: the icon and the title. */
    .crumbs {
      display: none;
    }

    /* Below it: the crumb before the current one ("‹ Boards") and the current page, in their place. */
    .header[data-crumbs] :is(.tile, .title, .gap) {
      display: none;
    }

    .header[data-crumbs] .crumbs {
      display: block;
      flex: 1;
      order: -1;
      min-width: 0;
    }

    .crumbs ol {
      padding: 0;
    }

    .crumb {
      font-size: var(--param-font-size);
    }

    .crumbs li:not(:nth-last-child(-n + 2)) {
      display: none;
    }

    .crumbs li:nth-last-child(2) {
      flex: 0 1 auto;
      max-width: 40%;
    }

    .crumbs li:nth-last-child(2)::before {
      flex: none;
      width: 1.125em;
      height: 1.125em;
      background: currentColor;
      content: '';
      mask: ${CHEVRON_LEFT} center / contain no-repeat;
      opacity: 1;
    }

    .crumbs li:last-child::before {
      display: none;
    }

    .crumbs li:last-child {
      flex: 1;
      margin-inline-start: 0.5em;
    }
  }
`;

const appFrameStyles: ThemedStyles = themedStyles(APP_FRAME_CSS);

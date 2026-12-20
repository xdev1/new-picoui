import { svgUrl } from '../nav-tree/styles.js';
import { themedStyles } from '../shared/stylesheet.js';

export { quickSearchStyles };

// Tabler's `search` (MIT), as a CSS image.
const searchIcon = svgUrl(`<path d='M3 10a7 7 0 1 0 14 0a7 7 0 1 0 -14 0M21 21l-6 -6'/>`, '1.75');

// The element has no box: only its dialog shows, a modal one in the top layer, in the upper part of the window.
const quickSearchCss = /* css */ `
  :host {
    display: contents;
  }

  :host([hidden]) {
    display: none;
  }

  .root {
    display: contents;
  }

  /* Nothing to see: it tells whether the element is shown at all (not in a hidden part of the page). Out of the
     flow, so it is no item of a flex or grid container around the element. */
  .probe {
    position: absolute;
  }

  .dialog {
    box-sizing: border-box;
    width: 36em;
    max-width: calc(100vw - 2em);
    margin: 12vh auto auto;
    padding: 0;
    border: 1px solid var(--param-divider-color);
    border-radius: var(--param-popup-border-radius);
    background: var(--param-background-color);
    color: var(--param-text-color);
    box-shadow: var(--param-popup-box-shadow);
    font-family: var(--param-font-family);
    font-size: var(--param-large-font-size);
    overflow: hidden;
    transition: opacity 120ms, translate 120ms;

    @starting-style {
      opacity: 0;
      translate: 0 -0.5em;
    }

    &::backdrop {
      background: light-dark(rgb(0 0 0 / 35%), rgb(0 0 0 / 55%));
    }

    @media (prefers-reduced-motion: reduce) {
      transition: none;
    }
  }

  /* Dark in every color scheme, like a top bar's menus: the theme's dark ground, and its colors of a dark scheme
     for all that is in it. */
  .dialog[data-appearance='dark'] {
    background: var(--param-dark-background-color);
    color-scheme: dark;
  }

  /* Over its anchor (the element sets the place inline): it hangs from the anchor's top edge, e.g. a top bar's
     bottom, so it has no round corners there. */
  .dialog[data-anchored] {
    border-start-start-radius: 0;
    border-start-end-radius: 0;
  }

  /* A narrow window: across it, at its top. */
  @media (max-width: 37.5em) {
    .dialog {
      width: auto;
      max-width: none;
      margin: 0.5em;
    }
  }

  .panel {
    display: flex;
    flex-direction: column;
    max-height: calc(100dvh - 12vh - 1em);
  }

  /* The field: the focus is always in it, so the ring is its row's, inside the dialog's frame. */
  .field {
    display: flex;
    flex: none;
    align-items: center;
    gap: 0.625em;
    padding: 0 0.875em;
    border-bottom: 1px solid var(--param-divider-color);

    &:focus-within {
      outline: 2px solid var(--param-accent-color);
      outline-offset: -2px;
    }
  }

  .search-icon {
    flex: none;
    width: 1.25em;
    height: 1.25em;
    background: var(--param-muted-text-color);
    mask: ${searchIcon} center / contain no-repeat;
  }

  .input {
    flex: 1 1 auto;
    min-width: 0;
    padding: 0.75em 0;
    border: 0;
    background: transparent;
    color: inherit;
    font: inherit;
    outline: none;

    &::placeholder {
      color: var(--param-muted-text-color);
    }
  }

  .list {
    flex: 1 1 auto;
    min-height: 0;
    max-height: 24em;
    padding: 0.375em;
    overflow-y: auto;
    overscroll-behavior: none;
    user-select: none;

    &:empty {
      display: none;
    }
  }

  /* A section without a heading after another one: a line in the heading's place. */
  .section + .section:not(:has(.heading)) {
    margin-top: 0.375em;
    padding-top: 0.375em;
    border-top: 1px solid var(--param-divider-color);
  }

  .heading {
    padding: 0.625em 0.625em 0.25em;
    color: var(--param-muted-text-color);
    font-size: var(--param-small-font-size);
    font-weight: 600;
  }

  .option {
    display: flex;
    align-items: center;
    gap: 0.75em;
    padding: 0.5em 0.625em;
    border-radius: var(--param-button-border-radius);
    cursor: pointer;

    &[data-active] {
      background: var(--param-hover-background-color);
    }
  }

  .icon {
    flex: none;
    width: 1.25em;
    height: 1.25em;
    color: var(--param-accent-color);
  }

  .text {
    display: flex;
    flex: 1 1 auto;
    flex-direction: column;
    min-width: 0;
  }

  .label {
    overflow: hidden;
    font-size: var(--param-font-size);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  /* Where the typed text is: stronger, in the accent, no ground of its own. */
  .mark {
    background: none;
    color: var(--param-accent-color);
    font-weight: 650;
  }

  .description {
    overflow: hidden;
    color: var(--param-muted-text-color);
    font-size: var(--param-small-font-size);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .bottom {
    display: flex;
    flex: none;
    align-items: center;
    justify-content: space-between;
    gap: 1em;
    padding: 0.5em 0.875em;
    border-top: 1px solid var(--param-divider-color);
    color: var(--param-muted-text-color);
  }

  .status {
    font-size: var(--param-small-font-size);

    &[data-failed] {
      color: var(--param-danger-color);
    }
  }

  .footer {
    display: flex;
    gap: 1em;
    font-size: var(--param-small-font-size);
    white-space: nowrap;
  }

  .hint {
    display: flex;
    align-items: center;
    gap: 0.25em;
  }

  .key {
    min-width: 1.5em;
    box-sizing: border-box;
    padding: 0 0.375em;
    border: 1px solid var(--param-divider-color);
    border-radius: 0.25em;
    font: inherit;
    line-height: 1.5;
    text-align: center;
  }

  /* No keys to show where there is no room, or no keyboard. */
  @media (max-width: 37.5em), (hover: none) {
    .footer {
      display: none;
    }
  }
`;

const quickSearchStyles = themedStyles(quickSearchCss);

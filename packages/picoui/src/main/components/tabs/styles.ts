import type { ThemedStyles } from '../shared/component.js';
import { themedStyles } from '../shared/stylesheet.js';

export { tabsStyles };

// The tabs: the tablist (a row with a divider below, or a column with one at its end) and the panels. The tabs and
// the panels are the element's children, styled through `::slotted`. The selected tab is marked by a line in the
// accent on the divider's side and a stronger label (a shadow, not a bolder font: the tab keeps its width).
const tabsCss = /* css */ `
  :host {
    display: flex;
    flex-direction: column;
    color: var(--ui-text-color);
    font-size: var(--ui-large-font-size);
    font-family: var(--ui-font-family);
  }

  :host([hidden]) {
    display: none;
  }

  :host([orientation='vertical']) {
    flex-direction: row;
  }

  /* The labels and the app's panels, at the size of a text. */
  slot {
    font-size: var(--ui-font-size);
  }

  .tablist {
    display: flex;
    flex: none;
    gap: 0.25em;
    border-bottom: 1px solid var(--ui-divider-color);
  }

  :host([data-align='end']:not([orientation='vertical'])) .tablist {
    justify-content: flex-end;
  }

  :host([orientation='vertical']) .tablist {
    flex-direction: column;
    gap: 2px;
    border-bottom: none;
    border-inline-end: 1px solid var(--ui-divider-color);
  }

  ::slotted([role='tab']) {
    display: inline-flex;
    align-items: center;
    gap: 0.5em;
    margin-bottom: -1px;
    padding: 0.6em 1em;
    border-bottom: 2px solid transparent;
    color: var(--ui-muted-text-color);
    white-space: nowrap;
    cursor: pointer;
    user-select: none;
  }

  /* A touch screen: a tab is as high as a finger needs (44px). */
  @media (pointer: coarse) {
    ::slotted([role='tab']) {
      box-sizing: border-box;
      min-height: calc(2.75 * var(--ui-large-font-size));
    }
  }

  :host([orientation='vertical']) ::slotted([role='tab']) {
    margin-bottom: 0;
    margin-inline-end: -1px;
    padding-block: 0.45em;
    border-bottom: none;
    border-inline-end: 2px solid transparent;
  }

  :host([orientation='vertical'][data-align='start']) ::slotted([role='tab']) {
    justify-content: flex-start;
  }

  :host([orientation='vertical'][data-align='end']) ::slotted([role='tab']) {
    justify-content: flex-end;
  }

  ::slotted([role='tab']:hover) {
    color: var(--ui-text-color);
  }

  ::slotted([aria-selected='true']) {
    border-bottom-color: var(--ui-accent-color);
    color: var(--ui-text-color);
    text-shadow: 0 0 0.5px currentColor, 0 0 0.5px currentColor;
  }

  :host([orientation='vertical']) ::slotted([aria-selected='true']) {
    border-inline-end-color: var(--ui-accent-color);
    background-color: var(--ui-highlight-background-color);
  }

  ::slotted([role='tab'][disabled]) {
    color: var(--ui-muted-text-color);
    opacity: 0.5;
    cursor: not-allowed;
  }

  ::slotted([role='tab']:focus-visible) {
    outline: 2px solid var(--ui-accent-color);
    outline-offset: -2px;
  }

  .panels {
    flex: 1;
    min-width: 0;
    min-height: 0;
    padding-block-start: 1em;
  }

  :host([orientation='vertical']) .panels {
    padding-block-start: 0;
    padding-inline-start: 1.5em;
  }

  ::slotted([role='tabpanel']) {
    display: block;
  }

  ::slotted([role='tabpanel'][hidden]) {
    display: none;
  }

  ::slotted([role='tabpanel']:focus-visible) {
    outline: 2px solid var(--ui-accent-color);
    outline-offset: var(--ui-focus-ring-offset);
  }
`;

// The tablist, and the tabs and panels through `::slotted`.
const tabsStyles: ThemedStyles = themedStyles(tabsCss);

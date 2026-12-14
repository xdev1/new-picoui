import type { UiTheme } from '../../api/theme.js';
import { themedStyleSheet } from '../shared/stylesheet.js';

export { tabsStyleSheet };

// The tabs: the tablist (a row with a divider below, or a column with one at its end) and the panels. The tabs and
// the panels are the element's children, styled through `::slotted`. The selected tab is marked by a line in the
// accent on the divider's side and a stronger label (a shadow, not a bolder font: the tab keeps its width).
const TABS_CSS = /* css */ `
  :host {
    display: flex;
    flex-direction: column;
    color: var(--param-text-color);
    font-size: var(--param-font-size);
  }

  :host([hidden]) {
    display: none;
  }

  :host([orientation='vertical']) {
    flex-direction: row;
  }

  .tablist {
    display: flex;
    flex: none;
    gap: 0.25rem;
    border-bottom: 1px solid var(--param-divider-color);
  }

  :host([data-align='end']:not([orientation='vertical'])) .tablist {
    justify-content: flex-end;
  }

  :host([orientation='vertical']) .tablist {
    flex-direction: column;
    gap: 2px;
    border-bottom: none;
    border-inline-end: 1px solid var(--param-divider-color);
  }

  ::slotted([role='tab']) {
    display: inline-flex;
    align-items: center;
    gap: 0.5em;
    margin-bottom: -1px;
    padding: 0.5rem 0.875rem;
    border-bottom: 2px solid transparent;
    color: var(--param-muted-text-color);
    white-space: nowrap;
    cursor: pointer;
    user-select: none;
  }

  :host([orientation='vertical']) ::slotted([role='tab']) {
    margin-bottom: 0;
    margin-inline-end: -1px;
    padding-block: 0.375rem;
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
    color: var(--param-text-color);
  }

  ::slotted([aria-selected='true']) {
    border-bottom-color: var(--param-accent-color);
    color: var(--param-text-color);
    text-shadow: 0 0 0.5px currentColor, 0 0 0.5px currentColor;
  }

  :host([orientation='vertical']) ::slotted([aria-selected='true']) {
    border-inline-end-color: var(--param-accent-color);
    background-color: var(--param-highlight-background-color);
  }

  ::slotted([role='tab'][disabled]) {
    color: var(--param-muted-text-color);
    opacity: 0.5;
    cursor: not-allowed;
  }

  ::slotted([role='tab']:focus-visible) {
    outline: 2px solid var(--param-accent-color);
    outline-offset: -2px;
  }

  .panels {
    flex: 1;
    min-width: 0;
    min-height: 0;
    padding-block-start: 1rem;
  }

  :host([orientation='vertical']) .panels {
    padding-block-start: 0;
    padding-inline-start: 1.5rem;
  }

  ::slotted([role='tabpanel']) {
    display: block;
  }

  ::slotted([role='tabpanel'][hidden]) {
    display: none;
  }

  ::slotted([role='tabpanel']:focus-visible) {
    outline: 2px solid var(--param-accent-color);
    outline-offset: var(--param-focus-ring-offset);
  }
`;

// One stylesheet per theme, shared by its tabs.
function tabsStyleSheet(theme: UiTheme): CSSStyleSheet {
  return themedStyleSheet(TABS_CSS, theme);
}

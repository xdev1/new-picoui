import { DataTableElement } from '../components/data-table/data-table-element.js';
import { defineUiElement } from './define.js';
// The provider too: it configures every element.
import './app-root.js';

declare global {
  interface HTMLElementTagNameMap {
    'ui-data-table': DataTableElement;
  }
}

defineUiElement('ui-data-table', DataTableElement);

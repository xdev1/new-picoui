import { ColumnElement } from '../components/columns/column-element.js';
import { ColumnsElement } from '../components/columns/columns-element.js';
import { defineUiElement } from './define.js';

declare global {
  interface HTMLElementTagNameMap {
    'ui-columns': ColumnsElement;
    'ui-column': ColumnElement;
  }
}

defineUiElement('ui-columns', ColumnsElement);
defineUiElement('ui-column', ColumnElement);

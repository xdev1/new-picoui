import { PaginationElement } from '../components/pagination/pagination-element.js';
import { defineUiElement } from './define.js';

declare global {
  interface HTMLElementTagNameMap {
    'ui-pagination': PaginationElement;
  }
}

defineUiElement('ui-pagination', PaginationElement);

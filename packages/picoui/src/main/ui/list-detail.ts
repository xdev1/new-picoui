import { ListDetailElement } from '../components/list-detail/list-detail-element.js';
import { defineUiElement } from './define.js';

declare global {
  interface HTMLElementTagNameMap {
    'ui-list-detail': ListDetailElement;
  }
}

defineUiElement('ui-list-detail', ListDetailElement);

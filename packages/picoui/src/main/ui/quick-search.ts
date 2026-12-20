import { QuickSearchElement } from '../components/quick-search/quick-search-element.js';
import { defineUiElement } from './define.js';

declare global {
  interface HTMLElementTagNameMap {
    'ui-quick-search': QuickSearchElement;
  }
}

defineUiElement('ui-quick-search', QuickSearchElement);

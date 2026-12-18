import { GridElement } from '../components/grid/grid-element.js';
import { defineUiElement } from './define.js';

declare global {
  interface HTMLElementTagNameMap {
    'ui-grid': GridElement;
  }
}

defineUiElement('ui-grid', GridElement);

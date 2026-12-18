import { CenterElement } from '../components/center/center-element.js';
import { defineUiElement } from './define.js';

declare global {
  interface HTMLElementTagNameMap {
    'ui-center': CenterElement;
  }
}

defineUiElement('ui-center', CenterElement);

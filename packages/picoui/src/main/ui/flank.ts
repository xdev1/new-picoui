import { FlankElement } from '../components/flank/flank-element.js';
import { defineUiElement } from './define.js';

declare global {
  interface HTMLElementTagNameMap {
    'ui-flank': FlankElement;
  }
}

defineUiElement('ui-flank', FlankElement);

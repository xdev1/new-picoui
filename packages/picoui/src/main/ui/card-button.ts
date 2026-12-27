import { CardButtonElement } from '../components/card-button/card-button-element.js';
import { defineUiElement } from './define.js';

declare global {
  interface HTMLElementTagNameMap {
    'ui-card-button': CardButtonElement;
  }
}

defineUiElement('ui-card-button', CardButtonElement);

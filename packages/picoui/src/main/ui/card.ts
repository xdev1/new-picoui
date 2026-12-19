import { CardElement } from '../components/card/card-element.js';
import { defineUiElement } from './define.js';
// The provider too: it configures every field.
import './app-root.js';

declare global {
  interface HTMLElementTagNameMap {
    'ui-card': CardElement;
  }
}

defineUiElement('ui-card', CardElement);

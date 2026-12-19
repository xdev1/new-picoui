import { AlertElement } from '../components/alert/alert-element.js';
import { defineUiElement } from './define.js';
// The provider too: it configures every field.
import './app-root.js';

declare global {
  interface HTMLElementTagNameMap {
    'ui-alert': AlertElement;
  }
}

defineUiElement('ui-alert', AlertElement);

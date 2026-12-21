import { DialogElement } from '../components/dialog/dialog-element.js';
import { defineUiElement } from './define.js';
// The provider too: it configures every field.
import './app-root.js';

declare global {
  interface HTMLElementTagNameMap {
    'ui-dialog': DialogElement;
  }
}

defineUiElement('ui-dialog', DialogElement);

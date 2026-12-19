import { LinkElement } from '../components/link/link-element.js';
import { defineUiElement } from './define.js';
// The provider too: it configures every field.
import './app-root.js';

declare global {
  interface HTMLElementTagNameMap {
    'ui-link': LinkElement;
  }
}

defineUiElement('ui-link', LinkElement);

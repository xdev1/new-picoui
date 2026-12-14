import { TopBarElement } from '../components/top-bar/top-bar-element.js';
import { defineUiElement } from './define.js';
// The provider too: it configures every element.
import './app-root.js';

declare global {
  interface HTMLElementTagNameMap {
    'ui-top-bar': TopBarElement;
  }
}

defineUiElement('ui-top-bar', TopBarElement);

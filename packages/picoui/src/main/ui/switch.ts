import { SwitchElement } from '../components/switch/switch-element.js';
import { defineUiElement } from './define.js';
// The provider too: it configures every field.
import './app-root.js';

declare global {
  interface HTMLElementTagNameMap {
    'ui-switch': SwitchElement;
  }
}

defineUiElement('ui-switch', SwitchElement);

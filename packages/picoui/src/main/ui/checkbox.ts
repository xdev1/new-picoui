import { CheckboxElement } from '../components/checkbox/checkbox-element.js';
import { defineUiElement } from './define.js';
// The provider too: it configures every field.
import './app-root.js';

declare global {
  interface HTMLElementTagNameMap {
    'ui-checkbox': CheckboxElement;
  }
}

defineUiElement('ui-checkbox', CheckboxElement);

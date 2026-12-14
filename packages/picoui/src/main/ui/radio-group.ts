import { RadioGroupElement } from '../components/radio-group/radio-group-element.js';
import { defineUiElement } from './define.js';
// The provider too: it configures every field.
import './app-root.js';

declare global {
  interface HTMLElementTagNameMap {
    'ui-radio-group': RadioGroupElement;
  }
}

defineUiElement('ui-radio-group', RadioGroupElement);

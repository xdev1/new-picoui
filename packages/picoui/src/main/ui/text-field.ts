import { TextFieldElement } from '../components/text-field/text-field-element.js';
import { defineUiElement } from './define.js';
// The provider too: it configures every field.
import './app-root.js';

declare global {
  interface HTMLElementTagNameMap {
    'ui-text-field': TextFieldElement;
  }
}

defineUiElement('ui-text-field', TextFieldElement);

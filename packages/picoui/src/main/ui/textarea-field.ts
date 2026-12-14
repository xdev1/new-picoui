import { TextareaFieldElement } from '../components/textarea-field/textarea-field-element.js';
import { defineUiElement } from './define.js';
// The provider too: it configures every field.
import './app-root.js';

declare global {
  interface HTMLElementTagNameMap {
    'ui-textarea-field': TextareaFieldElement;
  }
}

defineUiElement('ui-textarea-field', TextareaFieldElement);

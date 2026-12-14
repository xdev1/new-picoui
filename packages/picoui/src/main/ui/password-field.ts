import { PasswordFieldElement } from '../components/password-field/password-field-element.js';
import { defineUiElement } from './define.js';
// The provider too: it configures every field.
import './app-root.js';

declare global {
  interface HTMLElementTagNameMap {
    'ui-password-field': PasswordFieldElement;
  }
}

defineUiElement('ui-password-field', PasswordFieldElement);

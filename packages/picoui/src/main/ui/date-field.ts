import { DateFieldElement } from '../components/date-field/date-field-element.js';
import { defineUiElement } from './define.js';
// The provider too: it configures every field.
import './app-root.js';

declare global {
  interface HTMLElementTagNameMap {
    'ui-date-field': DateFieldElement;
  }
}

defineUiElement('ui-date-field', DateFieldElement);

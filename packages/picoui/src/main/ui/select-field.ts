import { FieldOptionElement } from '../components/field-option/field-option-element.js';
import { SelectFieldElement } from '../components/select-field/select-field-element.js';
import { defineUiElement } from './define.js';
// The provider too: it configures every field.
import './app-root.js';

declare global {
  interface HTMLElementTagNameMap {
    'ui-option': FieldOptionElement;
    'ui-select-field': SelectFieldElement;
  }
}

defineUiElement('ui-select-field', SelectFieldElement);
// Its option elements too: the field's options as markup.
defineUiElement('ui-option', FieldOptionElement);

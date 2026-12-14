import { ComboFieldElement } from '../components/combo-field/combo-field-element.js';
import { FieldOptionElement } from '../components/field-option/field-option-element.js';
import { defineUiElement } from './define.js';
// The provider too: it configures every field.
import './app-root.js';

declare global {
  interface HTMLElementTagNameMap {
    'ui-option': FieldOptionElement;
    'ui-combo-field': ComboFieldElement;
  }
}

defineUiElement('ui-combo-field', ComboFieldElement);
// Its option elements too: the field's options as markup.
defineUiElement('ui-option', FieldOptionElement);

import { AutocompleteFieldElement } from '../components/autocomplete-field/autocomplete-field-element.js';
import { defineUiElement } from './define.js';
// The provider too: it configures every field.
import './app-root.js';

declare global {
  interface HTMLElementTagNameMap {
    'ui-autocomplete-field': AutocompleteFieldElement;
  }
}

defineUiElement('ui-autocomplete-field', AutocompleteFieldElement);

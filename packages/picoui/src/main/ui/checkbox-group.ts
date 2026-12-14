import { CheckboxGroupElement } from '../components/checkbox-group/checkbox-group-element.js';
import { defineUiElement } from './define.js';
// The provider too: it configures every field.
import './app-root.js';

declare global {
  interface HTMLElementTagNameMap {
    'ui-checkbox-group': CheckboxGroupElement;
  }
}

defineUiElement('ui-checkbox-group', CheckboxGroupElement);

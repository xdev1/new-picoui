import { FormLayoutElement } from '../components/form-layout/form-layout-element.js';
import { defineUiElement } from './define.js';

declare global {
  interface HTMLElementTagNameMap {
    'ui-form-layout': FormLayoutElement;
  }
}

defineUiElement('ui-form-layout', FormLayoutElement);

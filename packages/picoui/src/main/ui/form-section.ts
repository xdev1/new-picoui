import { FormSectionElement } from '../components/form-section/form-section-element.js';
import { defineUiElement } from './define.js';

declare global {
  interface HTMLElementTagNameMap {
    'ui-form-section': FormSectionElement;
  }
}

defineUiElement('ui-form-section', FormSectionElement);

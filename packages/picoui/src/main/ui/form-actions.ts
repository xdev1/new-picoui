import { FormActionsElement } from '../components/form-actions/form-actions-element.js';
import { defineUiElement } from './define.js';

declare global {
  interface HTMLElementTagNameMap {
    'ui-form-actions': FormActionsElement;
  }
}

defineUiElement('ui-form-actions', FormActionsElement);

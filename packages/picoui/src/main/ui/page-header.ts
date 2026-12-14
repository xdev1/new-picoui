import { PageHeaderElement } from '../components/page-header/page-header-element.js';
import { defineUiElement } from './define.js';

declare global {
  interface HTMLElementTagNameMap {
    'ui-page-header': PageHeaderElement;
  }
}

defineUiElement('ui-page-header', PageHeaderElement);

import { AppRootElement } from '../components/app-root/app-root-element.js';
import { defineUiElement } from './define.js';

declare global {
  interface HTMLElementTagNameMap {
    'ui-app-root': AppRootElement;
  }
}

defineUiElement('ui-app-root', AppRootElement);

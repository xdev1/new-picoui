import { StatusViewElement } from '../components/status-view/status-view-element.js';
import { defineUiElement } from './define.js';
// The provider too: it configures every element.
import './app-root.js';

declare global {
  interface HTMLElementTagNameMap {
    'ui-status-view': StatusViewElement;
  }
}

defineUiElement('ui-status-view', StatusViewElement);

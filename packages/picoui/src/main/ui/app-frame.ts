import { AppFrameElement } from '../components/app-frame/app-frame-element.js';
import { defineUiElement } from './define.js';
// The provider too: it configures every element.
import './app-root.js';

declare global {
  interface HTMLElementTagNameMap {
    'ui-app-frame': AppFrameElement;
  }
}

defineUiElement('ui-app-frame', AppFrameElement);

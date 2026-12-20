import { PopoverElement } from '../components/popover/popover-element.js';
import { defineUiElement } from './define.js';
// The provider too: it configures every field.
import './app-root.js';

declare global {
  interface HTMLElementTagNameMap {
    'ui-popover': PopoverElement;
  }
}

defineUiElement('ui-popover', PopoverElement);

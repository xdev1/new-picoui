import { StackElement } from '../components/stack/stack-element.js';
import { defineUiElement } from './define.js';

declare global {
  interface HTMLElementTagNameMap {
    'ui-stack': StackElement;
  }
}

defineUiElement('ui-stack', StackElement);

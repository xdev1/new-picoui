import { TextElement } from '../components/text/text-element.js';
import { defineUiElement } from './define.js';

declare global {
  interface HTMLElementTagNameMap {
    'ui-text': TextElement;
  }
}

defineUiElement('ui-text', TextElement);

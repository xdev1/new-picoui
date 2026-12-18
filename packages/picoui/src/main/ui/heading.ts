import { HeadingElement } from '../components/heading/heading-element.js';
import { defineUiElement } from './define.js';

declare global {
  interface HTMLElementTagNameMap {
    'ui-heading': HeadingElement;
  }
}

defineUiElement('ui-heading', HeadingElement);

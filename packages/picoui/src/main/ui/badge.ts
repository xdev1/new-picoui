import { BadgeElement } from '../components/badge/badge-element.js';
import { defineUiElement } from './define.js';

declare global {
  interface HTMLElementTagNameMap {
    'ui-badge': BadgeElement;
  }
}

defineUiElement('ui-badge', BadgeElement);

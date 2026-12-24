import { MeterElement } from '../components/meter/meter-element.js';
import { defineUiElement } from './define.js';

declare global {
  interface HTMLElementTagNameMap {
    'ui-meter': MeterElement;
  }
}

defineUiElement('ui-meter', MeterElement);

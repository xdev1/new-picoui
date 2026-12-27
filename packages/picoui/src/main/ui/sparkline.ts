import { SparklineElement } from '../components/sparkline/sparkline-element.js';
import { defineUiElement } from './define.js';

declare global {
  interface HTMLElementTagNameMap {
    'ui-sparkline': SparklineElement;
  }
}

defineUiElement('ui-sparkline', SparklineElement);

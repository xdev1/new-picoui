import { SplitPanelElement } from '../components/split-panel/split-panel-element.js';
import { defineUiElement } from './define.js';

declare global {
  interface HTMLElementTagNameMap {
    'ui-split-panel': SplitPanelElement;
  }
}

defineUiElement('ui-split-panel', SplitPanelElement);

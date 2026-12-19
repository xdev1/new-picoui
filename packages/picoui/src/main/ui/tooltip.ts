import { TooltipElement } from '../components/tooltip/tooltip-element.js';
import { defineUiElement } from './define.js';
// The provider too: it configures every field.
import './app-root.js';

declare global {
  interface HTMLElementTagNameMap {
    'ui-tooltip': TooltipElement;
  }
}

defineUiElement('ui-tooltip', TooltipElement);

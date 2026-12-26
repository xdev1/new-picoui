import { TileElement } from '../components/tile/tile-element.js';
import { defineUiElement } from './define.js';

declare global {
  interface HTMLElementTagNameMap {
    'ui-tile': TileElement;
  }
}

defineUiElement('ui-tile', TileElement);

import { TreeViewElement } from '../components/tree-view/tree-view-element.js';
import { defineUiElement } from './define.js';

declare global {
  interface HTMLElementTagNameMap {
    'ui-tree-view': TreeViewElement;
  }
}

defineUiElement('ui-tree-view', TreeViewElement);

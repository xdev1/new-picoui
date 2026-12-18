import { ClusterElement } from '../components/cluster/cluster-element.js';
import { defineUiElement } from './define.js';

declare global {
  interface HTMLElementTagNameMap {
    'ui-cluster': ClusterElement;
  }
}

defineUiElement('ui-cluster', ClusterElement);

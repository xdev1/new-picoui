import { TabElement } from '../components/tab/tab-element.js';
import { TabPanelElement } from '../components/tab-panel/tab-panel-element.js';
import { TabsElement } from '../components/tabs/tabs-element.js';
import { defineUiElement } from './define.js';
// The provider too: it configures every field.
import './app-root.js';

declare global {
  interface HTMLElementTagNameMap {
    'ui-tabs': TabsElement;
    'ui-tab': TabElement;
    'ui-tab-panel': TabPanelElement;
  }
}

// The three together: tabs without their tab and panel elements are of no use.
defineUiElement('ui-tabs', TabsElement);
defineUiElement('ui-tab', TabElement);
defineUiElement('ui-tab-panel', TabPanelElement);

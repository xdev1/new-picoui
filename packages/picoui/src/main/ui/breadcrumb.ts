import { BreadcrumbElement } from '../components/breadcrumb/breadcrumb-element.js';
import { BreadcrumbItemElement } from '../components/breadcrumb-item/breadcrumb-item-element.js';
import { defineUiElement } from './define.js';
// The provider too: it configures every field.
import './app-root.js';

declare global {
  interface HTMLElementTagNameMap {
    'ui-breadcrumb': BreadcrumbElement;
    'ui-breadcrumb-item': BreadcrumbItemElement;
  }
}

// The two together: a breadcrumb written as markup needs its item elements.
defineUiElement('ui-breadcrumb', BreadcrumbElement);
defineUiElement('ui-breadcrumb-item', BreadcrumbItemElement);

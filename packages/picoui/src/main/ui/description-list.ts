import { DescriptionListElement } from '../components/description-list/description-list-element.js';
import { DescriptionListItemElement } from '../components/description-list-item/description-list-item-element.js';
import { defineUiElement } from './define.js';
// The provider too: it configures every field.
import './app-root.js';

declare global {
  interface HTMLElementTagNameMap {
    'ui-description-list': DescriptionListElement;
    'ui-description-list-item': DescriptionListItemElement;
  }
}

// The two together: a list's entries are its item elements.
defineUiElement('ui-description-list', DescriptionListElement);
defineUiElement('ui-description-list-item', DescriptionListItemElement);

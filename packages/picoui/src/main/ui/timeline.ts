import { TimelineElement } from '../components/timeline/timeline-element.js';
import { TimelineItemElement } from '../components/timeline-item/timeline-item-element.js';
import { defineUiElement } from './define.js';
// The provider too: it configures every field.
import './app-root.js';

declare global {
  interface HTMLElementTagNameMap {
    'ui-timeline': TimelineElement;
    'ui-timeline-item': TimelineItemElement;
  }
}

// The two together: a timeline's entries are its item elements.
defineUiElement('ui-timeline', TimelineElement);
defineUiElement('ui-timeline-item', TimelineItemElement);

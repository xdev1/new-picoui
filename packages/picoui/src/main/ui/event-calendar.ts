import { EventCalendarElement } from '../components/event-calendar/event-calendar-element.js';
import { defineUiElement } from './define.js';

declare global {
  interface HTMLElementTagNameMap {
    'ui-event-calendar': EventCalendarElement;
  }
}

defineUiElement('ui-event-calendar', EventCalendarElement);

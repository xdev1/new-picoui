import { DatePickerElement } from '../components/date-picker/date-picker-element.js';
import { defineUiElement } from './define.js';
// The provider too: it gives the theme and the texts.
import './app-root.js';

declare global {
  interface HTMLElementTagNameMap {
    'ui-date-picker': DatePickerElement;
  }
}

defineUiElement('ui-date-picker', DatePickerElement);

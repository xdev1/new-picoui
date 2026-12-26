import { FilePickerElement } from '../components/file-picker/file-picker-element.js';
import { defineUiElement } from './define.js';

declare global {
  interface HTMLElementTagNameMap {
    'ui-file-picker': FilePickerElement;
  }
}

defineUiElement('ui-file-picker', FilePickerElement);

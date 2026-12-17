import { FileUploadElement } from '../components/file-upload/file-upload-element.js';
import { defineUiElement } from './define.js';
// The provider too: it configures every element.
import './app-root.js';

declare global {
  interface HTMLElementTagNameMap {
    'ui-file-upload': FileUploadElement;
  }
}

defineUiElement('ui-file-upload', FileUploadElement);

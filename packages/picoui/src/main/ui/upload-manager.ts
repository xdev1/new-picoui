import { UploadManagerElement } from '../components/upload-manager/upload-manager-element.js';
import { defineUiElement } from './define.js';
// The provider too: it configures every element.
import './app-root.js';

declare global {
  interface HTMLElementTagNameMap {
    'ui-upload-manager': UploadManagerElement;
  }
}

defineUiElement('ui-upload-manager', UploadManagerElement);

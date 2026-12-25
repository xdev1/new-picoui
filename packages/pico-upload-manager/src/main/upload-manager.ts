// The entry `pico-upload-manager/upload-manager`: registers `<ui-upload-manager>`, and the provider (`<ui-app-root>`).
import 'picoui/app-root';
import { defineUiElement } from 'picoui/internal';

import { UploadManagerElement } from './upload-manager-element.js';

declare global {
  interface HTMLElementTagNameMap {
    'ui-upload-manager': UploadManagerElement;
  }
}

defineUiElement('ui-upload-manager', UploadManagerElement);

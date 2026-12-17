import type { FileUploadElement } from '../../main/components/file-upload/index.js';
import { createFileUploadClass } from '../../main/components/file-upload/index.js';
import { createFileUploadTheme } from '../../main/components/file-upload/themes/index.js';
import { demoI18nAdapter } from '../i18n.js';

// The example's file upload with a theme of its own, registered by importing this file.

declare global {
  interface HTMLElementTagNameMap {
    'app-invoice-upload': FileUploadElement;
  }
}

customElements.define(
  'app-invoice-upload',
  class extends createFileUploadClass({
    i18n: demoI18nAdapter,
    theme: createFileUploadTheme({
      borderRadius: '2px',
      buttonBorderRadius: '2px',
      dragOverBorderColor: 'light-dark(#0ca678, #20c997)',
      focusRingColor: 'light-dark(#0ca678, #20c997)',
      progressColor: 'light-dark(#0ca678, #20c997)',
    }),
  }) {},
);

// The entry `pico-tiptap/rich-text-editor`: registers `<ui-rich-text-editor>`, and the provider (`<ui-app-root>`).
import 'picoui/app-root';
import { defineUiElement } from 'picoui/add-on';

import { RichTextEditorElement } from './rich-text-editor-element.js';

declare global {
  interface HTMLElementTagNameMap {
    'ui-rich-text-editor': RichTextEditorElement;
  }
}

defineUiElement('ui-rich-text-editor', RichTextEditorElement);

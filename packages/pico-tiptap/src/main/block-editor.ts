// The entry `pico-tiptap/block-editor`: registers `<ui-block-editor>`, and the provider (`<ui-app-root>`).
import 'picoui/app-root';
import { defineUiElement } from 'picoui/internal';

import { BlockEditorElement } from './block-editor-element.js';

declare global {
  interface HTMLElementTagNameMap {
    'ui-block-editor': BlockEditorElement;
  }
}

defineUiElement('ui-block-editor', BlockEditorElement);

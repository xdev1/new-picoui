import type { Extensions } from '@tiptap/core';

import type { FieldModel, UiComponent } from 'picoui/vue';
import { createField } from 'picoui/vue/internal';

import type { BlockEditorBlock, ImagePicker, ImageUploader, LinkPicker, RichTextFormat, RichTextTool } from './api.js';
import { BlockEditorElement } from './block-editor-element.js';
import { RichTextEditorElement } from './rich-text-editor-element.js';

export type * from './api.js';
export type { BlockEditorProps, RichTextEditorProps };
export { BlockEditor, RichTextEditor };

/** The props both editors have; the value (`v-model`) is the text, as `format` says. */
type EditorProps = FieldModel<string> & {
  id?: string | undefined;
  name?: string | undefined;
  label?: string | undefined;
  description?: string | undefined;
  placeholder?: string | undefined;
  /** What the value is: `html` (the default) or `json`; the same for a field's life. */
  format?: RichTextFormat | undefined;
  required?: boolean | undefined;
  disabled?: boolean | undefined;
  readonly?: boolean | undefined;
  error?: string | undefined;
  rows?: number | undefined;
  maxRows?: number | undefined;
  /** More extensions of Tiptap; the same ones on every render: other ones are a new editor. */
  extensions?: Readonly<Extensions> | undefined;
  contentStyles?: string | undefined;
  pickLink?: LinkPicker | undefined;
  pickImage?: ImagePicker | undefined;
  uploadImage?: ImageUploader | undefined;
};

/** The props of the rich text editor. */
type RichTextEditorProps = EditorProps & {
  toolbar?: readonly RichTextTool[] | undefined;
};

/** The props of the block editor. */
type BlockEditorProps = EditorProps & {
  blocks?: readonly BlockEditorBlock[] | undefined;
  toolbar?: readonly RichTextTool[] | undefined;
};

/** The Vue component of the rich text editor (`RichTextEditorElement`). */
const RichTextEditor: UiComponent<RichTextEditorProps> = createField('rich-text-editor', RichTextEditorElement, {
  model: { property: 'value', type: String, event: 'input' },
});

/** The Vue component of the block editor (`BlockEditorElement`). */
const BlockEditor: UiComponent<BlockEditorProps> = createField('block-editor', BlockEditorElement, {
  model: { property: 'value', type: String, event: 'input' },
});

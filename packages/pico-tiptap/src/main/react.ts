import type { Extensions } from '@tiptap/core';
import type { ReactNode } from 'react';

import type { FieldBinding } from 'picoui/react';
import type { ElementProps } from 'picoui/react/internal';
import { createField } from 'picoui/react/internal';

import type { BlockEditorBlock, ImagePicker, ImageUploader, LinkPicker, RichTextFormat, RichTextTool } from './api.js';
import { BlockEditorElement } from './block-editor-element.js';
import { RichTextEditorElement } from './rich-text-editor-element.js';

export type * from './api.js';
export type { BlockEditorProps, RichTextEditorProps };
export { BlockEditor, RichTextEditor };

/** The props both editors have. */
type EditorProps = {
  name?: string;
  label?: string;
  description?: string;
  placeholder?: string;
  /** The text, as `format` says; set whenever it changes (not set: the field keeps the user's). */
  value?: string;
  /** The value of a new field and after a form's reset. */
  defaultValue?: string;
  /** What the value is: `html` (the default) or `json`; the same for a field's life. */
  format?: RichTextFormat;
  required?: boolean;
  disabled?: boolean;
  readOnly?: boolean;
  error?: string;
  rows?: number;
  maxRows?: number;
  /** More extensions of Tiptap; made outside the component: other ones are a new editor. */
  extensions?: Readonly<Extensions>;
  contentStyles?: string;
  pickLink?: LinkPicker;
  pickImage?: ImagePicker;
  uploadImage?: ImageUploader;
  /** Every change of the value by the user. */
  onChange?: (value: string) => void;
  /** The field lost the focus. */
  onBlur?: () => void;
  /** The binding to a field of the app's form: its value, its change, its blur and its error. */
  bind?: FieldBinding<string>;
};

/**
 * The props of the rich text editor; a prop without a note of its own sets the element's property
 * of the same name.
 */
type RichTextEditorProps = ElementProps<
  RichTextEditorElement,
  EditorProps & {
    toolbar?: readonly RichTextTool[];
  }
>;

/**
 * The props of the block editor; a prop without a note of its own sets the element's property of
 * the same name.
 */
type BlockEditorProps = ElementProps<
  BlockEditorElement,
  EditorProps & {
    blocks?: readonly BlockEditorBlock[];
    toolbar?: readonly RichTextTool[];
  }
>;

/** The React component of the rich text editor (`RichTextEditorElement`). */
const RichTextEditor: (props: RichTextEditorProps) => ReactNode = createField<
  RichTextEditorElement,
  RichTextEditorProps
>(
  'rich-text-editor',
  RichTextEditorElement,
  { changeEvent: 'input', defaults: { defaultValue: '' } },
);

/** The React component of the block editor (`BlockEditorElement`). */
const BlockEditor: (props: BlockEditorProps) => ReactNode = createField<BlockEditorElement, BlockEditorProps>(
  'block-editor',
  BlockEditorElement,
  { changeEvent: 'input', defaults: { defaultValue: '' } },
);

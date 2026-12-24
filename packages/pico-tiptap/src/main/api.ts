import type { Editor } from '@tiptap/core';

import type { IconContent, MenuEntry } from 'picoui';

export type {
  BlockEditorBlock,
  BlockEditorBlockName,
  BlockEditorCustomBlock,
  ImagePicker,
  ImageUploader,
  LinkPicker,
  RichTextCustomTool,
  RichTextFormat,
  RichTextImage,
  RichTextLink,
  RichTextTool,
  RichTextToolName,
};

/**
 * What an editor's value is: HTML, or Tiptap's document as a JSON text (what `JSON.stringify()` of
 * the editor's `getJSON()` gives).
 */
type RichTextFormat = 'html' | 'json';

/** A kind of block of the block editor's own; each needs no more than its name. */
type BlockEditorBlockName =
  | 'paragraph'
  | 'heading1'
  | 'heading2'
  | 'heading3'
  | 'bulletList'
  | 'orderedList'
  | 'blockquote'
  | 'codeBlock'
  | 'horizontalRule'
  | 'image';

/** An entry of the app's in the block editor's `/` menu. */
type BlockEditorCustomBlock = {
  /** Unique among the blocks. */
  id: string;
  /** Its name, which the typed text is searched in. */
  label: string;
  icon: IconContent;
  /**
   * Called with Tiptap's editor when the user chooses it; the cursor is where they typed the `/`,
   * which is gone. The focus goes back into the text after it, once a returned promise is settled:
   * so a dialog may be opened in it.
   */
  onSelect: (editor: Editor) => unknown;
};

/** An entry of the block editor's `/` menu. */
type BlockEditorBlock = BlockEditorBlockName | BlockEditorCustomBlock;

/** A tool of the field's own; each needs no more than its name. */
type RichTextToolName =
  | 'heading'
  | 'bold'
  | 'italic'
  | 'underline'
  | 'strike'
  | 'code'
  | 'bulletList'
  | 'orderedList'
  | 'blockquote'
  | 'codeBlock'
  | 'horizontalRule'
  | 'link'
  | 'image'
  | 'clearFormatting'
  | 'undo'
  | 'redo';

/** A tool of the app's: a button with an icon, or with `menu` a menu button. */
type RichTextCustomTool = {
  /** Unique in the toolbar. */
  id: string;
  /** The button's name for assistive tech, and its tooltip. */
  label: string;
  icon: IconContent;
  /**
   * Called on a click with Tiptap's editor, whose selection is still what the user chose. The
   * focus goes back into the text after it, once a returned promise is settled: so a dialog may be
   * opened in it.
   */
  onSelect?: (editor: Editor) => unknown;
  /** The entries of a menu, in place of `onSelect`. */
  menu?: (editor: Editor) => readonly MenuEntry[];
  /** Whether the button looks pressed; asked after every change of the text or the selection. */
  isActive?: (editor: Editor) => boolean;
  /** Whether it does nothing now; asked like `isActive`. */
  isDisabled?: (editor: Editor) => boolean;
};

/** An entry of the toolbar: a tool of the field's own, a separator (`'|'`), or a tool of the app's. */
type RichTextTool = RichTextToolName | '|' | RichTextCustomTool;

/** A link in the text. */
type RichTextLink = {
  /** Its address; `''` removes the link. */
  href: string;
  /** Its text; left out: the text stays, a new link without a selected text shows its address. */
  text?: string;
};

/** An image in the text. */
type RichTextImage = {
  src: string;
  /** What it shows, for whoever cannot see it. */
  alt?: string;
};

/**
 * The app's own way to choose a link, e.g. a dialog: called with the link at the cursor (`null`:
 * none). `null` or `undefined`: nothing changes.
 */
type LinkPicker = (
  current: RichTextLink | null,
) => RichTextLink | null | undefined | Promise<RichTextLink | null | undefined>;

/**
 * The app's own way to choose an image, e.g. its media library: called with the selected image
 * (`null`: none). `null` or `undefined`: nothing changes.
 */
type ImagePicker = (
  current: RichTextImage | null,
) => RichTextImage | null | undefined | Promise<RichTextImage | null | undefined>;

/**
 * Stores an image file and gives the image with its address. `signal`: aborted when the field
 * leaves the page. A rejected promise: the user is told, and the image goes.
 */
type ImageUploader = (file: File, signal: AbortSignal) => Promise<RichTextImage>;

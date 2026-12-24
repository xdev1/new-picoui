export { en, NAMESPACE };

/** The namespace of this package's texts in an `I18nAdapter`. */
const NAMESPACE = 'uiTiptap';

/** The English texts, the master of `locales/`: functions of their values and the locale. */
const en = {
  toolbar: (_: null) => 'Formatting',
  paragraph: (_: null) => 'Text',
  headingLevel: ({ level }: { level: number }) => `Heading ${level}`,
  heading: (_: null) => 'Text style',
  bold: (_: null) => 'Bold',
  italic: (_: null) => 'Italic',
  underline: (_: null) => 'Underline',
  strike: (_: null) => 'Strikethrough',
  code: (_: null) => 'Code',
  bulletList: (_: null) => 'Bulleted list',
  orderedList: (_: null) => 'Numbered list',
  blockquote: (_: null) => 'Quote',
  codeBlock: (_: null) => 'Code block',
  horizontalRule: (_: null) => 'Line',
  link: (_: null) => 'Link',
  image: (_: null) => 'Image',
  clearFormatting: (_: null) => 'Clear formatting',
  undo: (_: null) => 'Undo',
  redo: (_: null) => 'Redo',
  linkAddress: (_: null) => 'Address',
  linkText: (_: null) => 'Text',
  linkApply: (_: null) => 'Apply',
  linkRemove: (_: null) => 'Remove link',
  linkInvalid: (_: null) => 'Please enter a web or email address.',
  imageUploading: (_: null) => 'Please wait until the image is uploaded.',
  imageFailed: (_: null) => 'The image could not be uploaded.',
  blockHint: (_: null) => 'Type / for blocks',
  blockList: (_: null) => 'Blocks',
  blockAdd: (_: null) => 'Add a block below',
  blockMenu: (_: null) => 'Drag to move, click for more',
  blockTurnInto: (_: null) => 'Turn into',
  blockDuplicate: (_: null) => 'Duplicate',
  blockMoveUp: (_: null) => 'Move up',
  blockMoveDown: (_: null) => 'Move down',
  blockDelete: (_: null) => 'Delete',
};

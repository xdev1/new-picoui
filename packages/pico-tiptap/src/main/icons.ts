import type { BlockEditorBlockName, RichTextToolName } from './api.js';

export { blockIcons, gripIcon, icons, plusIcon };

// The tools' icons: Tabler's (MIT, see `THIRD-PARTY-NOTICES.md`), each a CSS image drawn as a mask.
const iconOf = (path: string): string =>
  `url("data:image/svg+xml,${
    encodeURIComponent(
      `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'><path d='${path}'/></svg>`,
    )
  }")`;

const icons = {
  bold: iconOf('M7 5h6a3.5 3.5 0 0 1 0 7h-6l0 -7M13 12h1a3.5 3.5 0 0 1 0 7h-7v-7'),
  italic: iconOf('M11 5l6 0M7 19l6 0M14 5l-4 14'),
  underline: iconOf('M7 5v5a5 5 0 0 0 10 0v-5M5 19h14'),
  strike: iconOf('M5 12l14 0M16 6.5a4 2 0 0 0 -4 -1.5h-1a3.5 3.5 0 0 0 0 7h2a3.5 3.5 0 0 1 0 7h-1.5a4 2 0 0 1 -4 -1.5'),
  code: iconOf('M7 8l-4 4l4 4M17 8l4 4l-4 4M14 4l-4 16'),
  bulletList: iconOf('M9 6l11 0M9 12l11 0M9 18l11 0M5 6l0 .01M5 12l0 .01M5 18l0 .01'),
  orderedList: iconOf('M11 6h9M11 12h9M12 18h8M4 16a2 2 0 1 1 4 0c0 .591 -.5 1 -1 1.5l-3 2.5h4M6 10v-6l-2 2'),
  blockquote: iconOf(
    'M6 15h15M21 19h-15M15 11h6M21 7h-6M9 9h1a1 1 0 1 1 -1 1v-2.5a2 2 0 0 1 2 -2M3 9h1a1 1 0 1 1 -1 1v-2.5a2 2 0 0 1 2 -2',
  ),
  codeBlock: iconOf('M14.5 4h2.5a3 3 0 0 1 3 3v10a3 3 0 0 1 -3 3h-10a3 3 0 0 1 -3 -3v-5M6 5l-2 2l2 2M10 9l2 -2l-2 -2'),
  horizontalRule: iconOf('M5 12l14 0'),
  link: iconOf(
    'M9 15l6 -6M11 6l.463 -.536a5 5 0 0 1 7.071 7.072l-.534 .464M13 18l-.397 .534a5.068 5.068 0 0 1 -7.127 0a4.972 4.972 0 0 1 0 -7.071l.524 -.463',
  ),
  image: iconOf(
    'M15 8h.01M3 6a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v12a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3v-12M3 16l5 -5c.928 -.893 2.072 -.893 3 0l5 5M14 14l1 -1c.928 -.893 2.072 -.893 3 0l3 3',
  ),
  clearFormatting: iconOf('M17 15l4 4m0 -4l-4 4M7 6v-1h11v1M7 19l4 0M13 5l-4 14'),
  undo: iconOf('M9 14l-4 -4l4 -4M5 10h11a4 4 0 1 1 0 8h-1'),
  redo: iconOf('M15 14l4 -4l-4 -4M19 10h-11a4 4 0 1 0 0 8h1'),
} as const satisfies Record<Exclude<RichTextToolName, 'heading'>, string>;

const blockIcons = {
  paragraph: iconOf('M6 4h12M12 4v16'),
  heading1: iconOf('M19 18v-8l-2 2M4 6v12M12 6v12M11 18h2M3 18h2M4 12h8M3 6h2M11 6h2'),
  heading2: iconOf(
    'M17 12a2 2 0 1 1 4 0c0 .591 -.417 1.318 -.816 1.858l-3.184 4.143l4 0M4 6v12M12 6v12M11 18h2M3 18h2M4 12h8M3 6h2M11 6h2',
  ),
  heading3: iconOf(
    'M19 14a2 2 0 1 0 -2 -2M17 16a2 2 0 1 0 2 -2M4 6v12M12 6v12M11 18h2M3 18h2M4 12h8M3 6h2M11 6h2',
  ),
  bulletList: icons.bulletList,
  orderedList: icons.orderedList,
  blockquote: icons.blockquote,
  codeBlock: icons.codeBlock,
  horizontalRule: icons.horizontalRule,
  image: icons.image,
} as const satisfies Record<BlockEditorBlockName, string>;

const plusIcon = iconOf('M12 5l0 14M5 12l14 0');

const gripIcon = iconOf('M9 5l0 .01M9 12l0 .01M9 19l0 .01M15 5l0 .01M15 12l0 .01M15 19l0 .01');

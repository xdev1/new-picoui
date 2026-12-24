import type { Editor } from '@tiptap/core';
import { getMarkRange } from '@tiptap/core';

import type { RichTextLink } from './api.js';

export { applyLink, hrefOf, linkAt };

type LinkPlace = { from: number; to: number; link: RichTextLink };

// The link at the cursor, or at the start of the selected text.
function placeOf(editor: Editor): LinkPlace | null {
  const { schema, selection, doc } = editor.state;
  const type = schema.marks['link'];

  if (type === undefined || !editor.isActive('link')) {
    return null;
  }

  const range = getMarkRange(selection.$from, type);

  return range === undefined ? null : {
    ...range,
    link: {
      href: String(editor.getAttributes('link')['href'] ?? ''),
      text: doc.textBetween(range.from, range.to),
    },
  };
}

/** The link the user is in; `null`: none. */
function linkAt(editor: Editor): RichTextLink | null {
  return placeOf(editor)?.link ?? null;
}

/** Changes the link the user is in, else makes one of the selected text, else inserts one. */
function applyLink(editor: Editor, { href, text }: RichTextLink): void {
  const place = placeOf(editor);
  const { selection } = editor.state;

  if (href === '') {
    if (place !== null) {
      editor.chain().setTextSelection(place).unsetLink().setTextSelection(selection).run();
    }

    return;
  }

  // Tiptap's rule for an address that must not become a link (`javascript:`).
  if (!editor.can().setLink({ href })) {
    return;
  }

  const range = place ?? selection;

  if (place === null ? selection.empty : text !== undefined && text !== '' && text !== place.link.text) {
    editor
      .chain()
      .insertContentAt({ from: range.from, to: range.to }, {
        type: 'text',
        text: text === undefined || text === '' ? href : text,
        marks: [{ type: 'link', attrs: { href } }],
      })
      // What the user types next is no part of it.
      .unsetMark('link')
      .run();
  } else {
    editor.chain().setTextSelection({ from: range.from, to: range.to }).setLink({ href }).run();
  }
}

/** An address as the user types it: `example.com` is a web address, `ada@example.com` an email address. */
function hrefOf(address: string): string {
  const text = address.trim();

  if (text === '' || /^(?![\w.-]+:\d)(?:[a-z][a-z\d+.-]*:|[/#?.])/i.test(text)) {
    return text;
  }

  return /^[^\s/@]+@[^\s/@]+$/.test(text) ? `mailto:${text}` : `https://${text}`;
}

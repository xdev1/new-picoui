import type { Editor, JSONContent } from '@tiptap/core';
import type { NodeType, Schema } from '@tiptap/pm/model';

import type { RichTextFormat } from './api.js';

export { contentOf, isEmptyValue, valueOf };

/** Whether a value, in either format, is a text of empty paragraphs only. */
function isEmptyValue(value: string): boolean {
  if (/^(?:\s|&nbsp;|<\/?p>|<br\s*\/?>)*$/i.test(value)) {
    return true;
  }

  const json = documentOf(value);

  return json !== null
    && childrenOf(json).every((child) =>
      child.type === 'paragraph'
      && childrenOf(child).every(({ type, text }) => type === 'hardBreak' || (type === 'text' && text?.trim() === ''))
    );
}

/** The editor's text as a value. */
function valueOf(editor: Editor, format: RichTextFormat): string {
  return format === 'json' ? JSON.stringify(editor.getJSON()) : editor.getHTML();
}

/** What the editor shows for a value: as with HTML, of a node or mark it does not know only the text stays. */
function contentOf(value: string, format: RichTextFormat, schema: Schema): string | JSONContent {
  if (format === 'html' || value === '') {
    return value;
  }

  try {
    const json = documentOf(value);

    if (json === null) {
      throw new TypeError('The value of an editor with the format "json" must be a document of Tiptap as JSON.');
    }

    const node = schema.nodeFromJSON({ ...json, content: knownChildren(json, schema.topNodeType, schema) });

    node.check();

    return node.toJSON() as JSONContent;
  } catch (error) {
    console.error(error);

    return '';
  }
}

// The document a JSON text has; `null`: it is none.
function documentOf(value: string): JSONContent | null {
  if (!value.trimStart().startsWith('{')) {
    return null;
  }

  try {
    const json = JSON.parse(value) as JSONContent;

    return json.type === 'doc' ? json : null;
  } catch {
    return null;
  }
}

function childrenOf({ content }: JSONContent): readonly JSONContent[] {
  return Array.isArray(content) ? content : [];
}

function knownChildren(json: JSONContent, parent: NodeType, schema: Schema): JSONContent[] {
  return childrenOf(json).flatMap((child) => {
    const type = schema.nodes[child.type ?? ''];

    if (type !== undefined) {
      const marks = child.marks?.filter((mark) => mark.type in schema.marks);

      return [{
        ...child,
        ...(marks !== undefined && { marks }),
        ...(child.content !== undefined && { content: knownChildren(child, type, schema) }),
      }];
    }

    // What was in it takes its place; a line of text needs a paragraph around it.
    const isLine = !parent.inlineContent && childrenOf(child).some(({ type }) => schema.nodes[type ?? '']?.isInline);

    return isLine
      ? [{ type: 'paragraph', content: knownChildren(child, schema.nodes['paragraph']!, schema) }]
      : knownChildren(child, parent, schema);
  });
}

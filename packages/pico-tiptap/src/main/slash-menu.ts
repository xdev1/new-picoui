import type { Editor, Range } from '@tiptap/core';
import type { Transaction } from '@tiptap/pm/state';
import type { EditorView } from '@tiptap/pm/view';

import type { VElement } from 'picoui/internal';
import { h, Icon, render, setAttribute } from 'picoui/internal';

import type { BlockEditorBlock, BlockEditorBlockName } from './api.js';
import { blockCommands } from './blocks.js';
import type { EditorController } from './editor-controller.js';
import { divOf } from './editor-controller.js';
import { blockIcons } from './icons.js';
import type { Localizer } from './texts/localizer.js';

export { nameOfBlock, SlashMenu };

// What Tiptap makes a block of when it is typed at a line's start; the menu shows it, and it finds the block too.
const typedKeys: Readonly<Partial<Record<BlockEditorBlockName, string>>> = {
  heading1: '#',
  heading2: '##',
  heading3: '###',
  bulletList: '-',
  orderedList: '1.',
  blockquote: '>',
  codeBlock: '```',
  horizontalRule: '---',
};

// Short names, the same in every language.
const shortNames: Readonly<Partial<Record<BlockEditorBlockName, string>>> = {
  heading1: 'h1',
  heading2: 'h2',
  heading3: 'h3',
  bulletList: 'ul',
  orderedList: 'ol',
  horizontalRule: 'hr',
};

/** The name of a kind of block. */
function nameOfBlock(name: BlockEditorBlockName, text: Localizer): string {
  return name === 'heading1' || name === 'heading2' || name === 'heading3'
    ? text('headingLevel', { level: Number(name.at(-1)) })
    : text(name, null);
}

/**
 * The menu of the blocks: opened by a `/` at a line's start or after a space, narrowed by what is typed after it. The
 * focus stays in the text.
 */
class SlashMenu {
  readonly #field: EditorController;

  readonly #popup = divOf({ class: 'slash', id: 'blocks', part: 'block-menu', role: 'listbox', popover: 'manual' });

  readonly #anchor = divOf({ class: 'anchor slash-anchor' });

  readonly #getBlocks: () => readonly BlockEditorBlock[];

  // Where the typed text starts, and whether with a `/`; `null`: not asked for.
  #start: { pos: number; slash: boolean } | null = null;

  #query = '';

  #matches: readonly BlockEditorBlock[] = [];

  #active = 0;

  constructor(field: EditorController, getBlocks: () => readonly BlockEditorBlock[]) {
    this.#field = field;
    this.#getBlocks = getBlocks;
    field.text.append(this.#anchor, this.#popup);
    // The focus stays in the text.
    this.#popup.addEventListener('mousedown', (event) => event.preventDefault());
  }

  get isOpen(): boolean {
    return this.#start !== null && this.#matches.length > 0;
  }

  /** Opens it at the cursor, without a `/`. */
  open(editor: Editor): void {
    this.#start = { pos: editor.state.selection.from, slash: false };
    this.#query = '';
    this.#active = 0;
    this.#field.requestUpdate();
  }

  /** The user types a text: a `/` opens it. */
  typed(view: EditorView, from: number, text: string): void {
    const { parent, parentOffset } = view.state.doc.resolve(from);
    const before = parent.textBetween(0, parentOffset, undefined, ' ');

    if (text === '/' && !parent.type.spec.code && /(?:^|\s)$/.test(before)) {
      this.#start = { pos: from, slash: true };
      this.#query = '';
      this.#active = 0;
    }
  }

  /** The text or the selection changed. */
  follow(transaction: Transaction): void {
    if (this.#start === null) {
      return;
    }

    const { doc, selection, mapping } = transaction;
    const { slash } = this.#start;
    const pos = mapping.map(this.#start.pos, -1);
    const $head = selection.$head;
    const isInLine = selection.empty && pos >= $head.start() && pos <= $head.pos;
    const typed = isInLine ? doc.textBetween(pos, $head.pos) : '';

    if (!isInLine || (slash && !typed.startsWith('/'))) {
      this.#start = null;

      return;
    }

    const query = typed.slice(slash ? 1 : 0);

    this.#start = { pos, slash };

    if (query !== this.#query) {
      this.#query = query;
      this.#active = 0;
    }
  }

  /** A key in the text; whether it was the menu's. */
  key(editor: Editor, event: KeyboardEvent): boolean {
    if (!this.isOpen || event.isComposing || event.ctrlKey || event.metaKey || event.altKey) {
      return false;
    }

    const count = this.#matches.length;

    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      this.#active = (this.#active + (event.key === 'ArrowDown' ? 1 : -1) + count) % count;
      this.#field.requestUpdate();
    } else if (event.key === 'Enter' || event.key === 'Tab') {
      this.#choose(editor, this.#matches[this.#active]!);
    } else if (event.key === 'Escape') {
      this.close();
    } else {
      return false;
    }

    return true;
  }

  close(): void {
    this.#start = null;
    this.#field.requestUpdate();
  }

  render(editor: Editor): void {
    if (this.#start !== null && (!editor.isEditable || !this.#field.focused)) {
      this.#start = null;
    }

    const text = this.#field.texts;

    this.#matches = this.#start === null ? [] : this.#found(text);
    this.#active = Math.min(this.#active, Math.max(0, this.#matches.length - 1));

    const { isOpen } = this;
    const control = editor.view.dom;

    this.#popup.setAttribute('aria-label', text('blockList', null));
    render(
      h(
        'div',
        { style: 'display: contents', role: 'presentation' },
        isOpen ? this.#matches.map((block, index) => this.#option(editor, block, index, text)) : [],
      ),
      this.#popup,
    );
    setAttribute(control, 'aria-controls', isOpen ? 'blocks' : null);
    setAttribute(control, 'aria-activedescendant', isOpen ? `block-${this.#active}` : null);

    if (isOpen) {
      this.#field.placeAt(this.#anchor, editor, this.#start!.pos, this.#start!.pos);
      this.#popup.showPopover();
      this.#popup.querySelector('[aria-selected=true]')?.scrollIntoView({ block: 'nearest' });
    } else {
      this.#popup.hidePopover();
    }
  }

  #found(text: Localizer): readonly BlockEditorBlock[] {
    const words = this.#query.toLowerCase().split(/\s+/).filter((word) => word !== '');

    return this.#getBlocks().filter((block) => {
      if (block === 'image' && !this.#field.hasImages) {
        return false;
      }

      const names = typeof block === 'object'
        ? block.label
        : `${nameOfBlock(block, text)} ${shortNames[block] ?? ''} ${typedKeys[block] ?? ''}`;

      return words.every((word) => names.toLowerCase().includes(word));
    });
  }

  #option(editor: Editor, block: BlockEditorBlock, index: number, text: Localizer): VElement {
    const isOwn = typeof block === 'object';
    const keys = isOwn ? undefined : typedKeys[block];

    return h(
      'div',
      {
        key: isOwn ? `own-${block.id}` : block,
        id: `block-${index}`,
        class: 'slash-block',
        role: 'option',
        'aria-selected': String(index === this.#active),
        onpointermove: () => {
          if (index !== this.#active) {
            this.#active = index;
            this.#field.requestUpdate();
          }
        },
        onclick: () => this.#choose(editor, block),
      },
      Icon({ class: 'icon', icon: isOwn ? block.icon : blockIcons[block] }),
      h('span', null, isOwn ? block.label : nameOfBlock(block, text)),
      keys === undefined ? null : h('span', { class: 'slash-keys', 'aria-hidden': 'true' }, keys),
    );
  }

  #choose(editor: Editor, block: BlockEditorBlock): void {
    if (this.#start === null) {
      return;
    }

    const range: Range = { from: this.#start.pos, to: editor.state.selection.from };
    const chain = () => editor.chain().focus().deleteRange(range);

    this.#start = null;

    if (typeof block === 'object') {
      chain().run();
      void this.#field.pick((given) => block.onSelect(given));
    } else if (block === 'image') {
      chain().run();
      void this.#field.chooseImage();
    } else {
      blockCommands[block](chain()).run();
    }
  }
}

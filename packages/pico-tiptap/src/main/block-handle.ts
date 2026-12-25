import type { Editor } from '@tiptap/core';
import { Fragment as Content } from '@tiptap/pm/model';
import type { Transaction } from '@tiptap/pm/state';
import { TextSelection } from '@tiptap/pm/state';

import type { MenuEntry } from 'picoui';
import { ButtonElement, MenuButtonElement } from 'picoui';
import { createRegistry, h, hasOpenPopup, Icon, render, withTooltip } from 'picoui/internal';

import type { BlockEditorBlock } from './api.js';
import type { Block } from './blocks.js';
import {
  blockAtCursor,
  blockNameOf,
  blocksOf,
  duplicateBlock,
  isAllowedAt,
  isConvertible,
  moveBlock,
  neighborGap,
  removeBlock,
  turnInto,
} from './blocks.js';
import type { EditorController } from './editor-controller.js';
import { divOf } from './editor-controller.js';
import { blockIcons, gripIcon, plusIcon } from './icons.js';
import { nameOfBlock } from './slash-menu.js';
import { tooltipTag } from './toolbar.js';

export { BlockHandle };

const buttonTag = createRegistry('rich-text-block-button', () => class extends ButtonElement {});
const gripTag = createRegistry('rich-text-block-grip', () => class extends MenuButtonElement {});

// How far the pointer goes until a press on the grip is a drag, in pixels.
const DRAG_DISTANCE = 4;

// How near to its end the pointer scrolls what it drags in, in pixels.
const SCROLL_EDGE = 32;

type Drag = {
  readonly pos: number;
  readonly startY: number;
  y: number;
  active: boolean;
  gap: number | null;
  readonly end: AbortController;
};

type BlockHandleConfig = {
  getBlocks: () => readonly BlockEditorBlock[];
  /** The user wants another block at the cursor. */
  onAdd: (editor: Editor) => void;
};

/**
 * What is beside a block, the one under the pointer or else the one with the cursor: a plus for a new block below, and a
 * grip, which drags it and opens its menu.
 */
class BlockHandle {
  readonly #field: EditorController;

  readonly #config: BlockHandleConfig;

  readonly #element = divOf({ class: 'handle', part: 'handle' });

  readonly #line = divOf({ class: 'drop-line' });

  // The block under the pointer.
  #hovered: number | null = null;

  #block: Block | null = null;

  #drag: Drag | null = null;

  // The click after a drag is none.
  #dragged = false;

  // The menu's entries, the same ones while nothing they show changed: others would close an open submenu.
  #menu: { key: string; blocks: readonly BlockEditorBlock[]; entries: readonly MenuEntry[] } | null = null;

  constructor(field: EditorController, config: BlockHandleConfig) {
    this.#field = field;
    this.#config = config;
    this.#element.hidden = true;
    this.#line.hidden = true;
    field.text.append(this.#element, this.#line);

    field.text.addEventListener('pointermove', (event) => {
      if (event.pointerType !== 'touch' && event.buttons === 0) {
        this.#hover(this.#blockAt(event.clientY)?.pos ?? null);
      }
    });

    field.text.addEventListener('pointerleave', () => this.#hover(null));
    // Whoever types is not pointing: the block with the cursor counts.
    field.text.addEventListener('keydown', () => this.#hover(null));

    // The cursor stays in the text.
    this.#element.addEventListener('mousedown', (event) => event.preventDefault());

    this.#element.addEventListener('click', (event) => {
      if (this.#dragged) {
        this.#dragged = false;
        event.stopPropagation();
      }
    }, { capture: true });
  }

  /** The place of the block the user drags. */
  get draggedPos(): number | null {
    return this.#drag?.active === true ? this.#drag.pos : null;
  }

  /** Opens the menu of the block with the cursor. */
  focus(): void {
    this.#hovered = null;
    this.#field.requestUpdate();
    // Reading the editor renders first, so the grip is at that block.
    void this.#field.editor;
    this.#element.querySelector('.grip')?.shadowRoot?.querySelector('button')?.click();
  }

  /** The text changed: the places in it too. */
  follow({ mapping, docChanged }: Transaction): void {
    if (docChanged && this.#hovered !== null) {
      this.#hovered = mapping.map(this.#hovered);
    }

    if (docChanged && this.#drag !== null) {
      this.#stop();
    }
  }

  /** Moves the block with the cursor by one; whether there is one. */
  moveByKey(editor: Editor, step: -1 | 1): boolean {
    const block = blockAtCursor(editor.state.selection);

    if (block !== null) {
      this.#move(editor, block, step);
    }

    return block !== null;
  }

  render(editor: Editor): void {
    const { doc, selection } = editor.state;

    if (!this.#isBusy()) {
      const cursor = this.#field.focused ? blockAtCursor(selection) : null;

      this.#block = blocksOf(doc).find(({ pos }) => pos === this.#hovered) ?? cursor;
    }

    const block = editor.isEditable ? this.#block : null;

    this.#element.hidden = block === null || !this.#place(editor, block);

    if (block === null) {
      return;
    }

    const text = this.#field.texts;

    render(
      h('div', { style: 'display: contents' }, [
        withTooltip(
          tooltipTag(),
          text('blockAdd', null),
          h(
            buttonTag(),
            {
              key: 'add',
              class: 'handle-button',
              type: 'button',
              variant: 'subtle',
              size: 'small',
              tabindex: '-1',
              'aria-label': text('blockAdd', null),
              onclick: () => this.#add(editor),
            },
            Icon({ class: 'icon', icon: plusIcon }),
          ),
        ),
        withTooltip(
          tooltipTag(),
          text('blockMenu', null),
          h(
            gripTag(),
            {
              key: 'grip',
              class: 'handle-button grip',
              variant: 'subtle',
              size: 'small',
              chevronless: true,
              tabindex: '-1',
              'aria-label': text('blockMenu', null),
              items: this.#entries(editor, block),
              onpointerdown: (event: PointerEvent) => this.#press(editor, event),
            },
            Icon({ class: 'icon', icon: gripIcon }),
          ),
        ),
      ]),
      this.#element,
    );
  }

  #hover(pos: number | null): void {
    if (pos !== this.#hovered && !this.#isBusy()) {
      this.#hovered = pos;
      this.#field.requestUpdate();
    }
  }

  // While its menu is open or it is dragged, it stays at its block.
  #isBusy(): boolean {
    const grip = this.#element.querySelector('.grip');

    return this.#drag !== null || (grip !== null && hasOpenPopup(grip));
  }

  // At the first line of the block; whether that is in sight.
  #place(editor: Editor, { pos }: Block): boolean {
    const element = editor.view.nodeDOM(pos);

    if (!(element instanceof HTMLElement)) {
      return false;
    }

    const style = getComputedStyle(element);
    const box = element.getBoundingClientRect();
    const frame = editor.view.dom.getBoundingClientRect();
    const line = Math.min(parseFloat(style.lineHeight) || Infinity, box.height);
    const middle = box.top + (parseFloat(style.paddingTop) || 0) + line / 2;

    this.#element.style.top = `${middle - this.#field.text.getBoundingClientRect().top}px`;
    this.#element.style.translate = '0 -50%';

    return middle > frame.top && middle < frame.bottom;
  }

  #entries(editor: Editor, block: Block): readonly MenuEntry[] {
    const text = this.#field.texts;
    const { doc } = editor.state;
    const blocks = this.#config.getBlocks();
    const current = blockNameOf(doc, block);
    const isFirst = neighborGap(doc, block, -1) === null;
    const isLast = neighborGap(doc, block, 1) === null;
    // Of an extension's block nothing is known: it may have no text to keep.
    const kinds = current !== null && isConvertible(current)
      ? blocks.filter((kind) => typeof kind === 'string').filter(isConvertible)
      : [];
    const key = [current, isFirst, isLast, text('blockDelete', null)].join();

    if (this.#menu?.key === key && this.#menu.blocks === blocks) {
      return this.#menu.entries;
    }

    const run = (action: (given: Block) => unknown) => () => {
      const pos = this.#block?.pos;
      const node = pos === undefined ? null : editor.state.doc.nodeAt(pos);

      if (pos !== undefined && node !== null) {
        action({ pos, node });
        editor.commands.focus();
      }
    };

    const entries: readonly MenuEntry[] = [
      ...(kinds.length === 0 ? [] : [{
        items: [{
          label: text('blockTurnInto', null),
          submenu: kinds.map((kind) => ({
            label: nameOfBlock(kind, text),
            icon: blockIcons[kind],
            kind: 'radio' as const,
            checked: kind === current,
            onSelect: run((given) => turnInto(editor, given, kind)),
          })),
        }],
      }]),
      {
        items: [
          {
            label: text('blockMoveUp', null),
            shortcut: 'Alt ↑',
            disabled: isFirst,
            onSelect: run((given) => this.#move(editor, given, -1)),
          },
          {
            label: text('blockMoveDown', null),
            shortcut: 'Alt ↓',
            disabled: isLast,
            onSelect: run((given) => this.#move(editor, given, 1)),
          },
          {
            label: text('blockDuplicate', null),
            onSelect: run((given) => editor.view.dispatch(duplicateBlock(editor.state.tr, given))),
          },
        ],
      },
      {
        items: [{
          label: text('blockDelete', null),
          danger: true,
          onSelect: run((given) => editor.view.dispatch(removeBlock(editor.state.tr, given))),
        }],
      },
    ];

    this.#menu = { key, blocks, entries };

    return entries;
  }

  #move(editor: Editor, block: Block, step: -1 | 1): void {
    const gap = neighborGap(editor.state.doc, block, step);

    if (gap !== null) {
      editor.view.dispatch(moveBlock(editor.state.tr, block, gap));
    }
  }

  // An empty paragraph below, or this one when it is empty; an item gets an item.
  #add(editor: Editor): void {
    const block = this.#block;

    if (block === null) {
      return;
    }

    const { tr, schema } = editor.state;
    const { pos, node } = block;
    const paragraph = schema.nodes['paragraph']!;
    const isItem = tr.doc.resolve(pos).depth > 0;
    let start = pos;

    if (node.type !== paragraph || node.content.size > 0) {
      start = pos + node.nodeSize;
      tr.insert(start, isItem ? node.type.create(null, Content.from(paragraph.create())) : paragraph.create());
    }

    editor.view.dispatch(tr.setSelection(TextSelection.create(tr.doc, start + (isItem ? 2 : 1))).scrollIntoView());
    // At once, not with the next frame like the command: the menu is only open while the focus is in the text.
    editor.view.focus();
    this.#hovered = null;
    this.#config.onAdd(editor);
  }

  // The last block that starts above the height: of an item with items in it the innermost one.
  #blockAt(y: number): Block | undefined {
    const editor = this.#field.editor;

    return editor === null ? undefined : blocksOf(editor.state.doc).findLast(({ pos }, index) => {
      const element = editor.view.nodeDOM(pos);

      return element instanceof HTMLElement && (index === 0 || element.getBoundingClientRect().top <= y);
    });
  }

  #press(editor: Editor, event: PointerEvent): void {
    if (event.button !== 0 || this.#block === null || this.#drag !== null) {
      return;
    }

    const end = new AbortController();
    const { signal } = end;
    const { pointerId } = event;

    const drag: Drag = {
      pos: this.#block.pos,
      startY: event.clientY,
      y: event.clientY,
      active: false,
      gap: null,
      end,
    };

    this.#dragged = false;
    this.#drag = drag;

    document.addEventListener('pointermove', (move) => {
      if (move.pointerId !== pointerId) {
        return;
      }

      drag.y = move.clientY;

      if (!drag.active && Math.abs(drag.y - drag.startY) > DRAG_DISTANCE) {
        drag.active = true;
        this.#element.toggleAttribute('data-dragging', true);
        // The block looks dragged.
        editor.view.dispatch(editor.state.tr.setMeta('addToHistory', false));
        this.#follow(editor, drag);
      }
    }, { signal });

    document.addEventListener('pointerup', (up) => {
      if (up.pointerId === pointerId) {
        this.#dragged = drag.active;
        this.#drop(editor, drag);
        // Released elsewhere, no click follows.
        setTimeout(() => this.#dragged = false);
      }
    }, { signal });

    document.addEventListener('pointercancel', () => this.#stop(), { signal });

    document.addEventListener('keydown', (key) => {
      if (key.key === 'Escape' && drag.active) {
        key.preventDefault();
        key.stopPropagation();
        this.#dragged = true;
        this.#stop();
      }
    }, { signal, capture: true });
  }

  // On every frame of a drag: the line where the block would go, and the scrolling at an end.
  #follow(editor: Editor, drag: Drag): void {
    if (this.#drag !== drag || editor.isDestroyed) {
      return;
    }

    const control = editor.view.dom;
    const isOwnScroll = control.scrollHeight > control.clientHeight;
    const scrolled = isOwnScroll ? control : document.scrollingElement!;
    const { top, bottom } = isOwnScroll ? control.getBoundingClientRect() : { top: 0, bottom: innerHeight };

    if (drag.y < top + SCROLL_EDGE) {
      scrolled.scrollTop -= 8;
    } else if (drag.y > bottom - SCROLL_EDGE) {
      scrolled.scrollTop += 8;
    }

    const place = this.#nearestGap(editor, drag);

    drag.gap = place?.gap ?? null;
    this.#line.hidden = place === null;

    if (place !== null) {
      const box = this.#field.text.getBoundingClientRect();

      this.#line.style.top = `${Math.min(Math.max(place.y - box.top, 1), box.height - 1)}px`;
      this.#line.style.left = `${place.left - box.left}px`;
    }

    requestAnimationFrame(() => this.#follow(editor, drag));
  }

  #nearestGap(editor: Editor, drag: Drag): { gap: number; y: number; left: number } | null {
    const { doc } = editor.state;
    const node = doc.nodeAt(drag.pos);

    if (node === null) {
      return null;
    }

    const block = { pos: drag.pos, node };
    let nearest: { gap: number; y: number; left: number } | null = null;

    const offer = (gap: number, y: number, left: number) => {
      if (
        (nearest === null || Math.abs(y - drag.y) < Math.abs(nearest.y - drag.y)) && isAllowedAt(doc, block, gap)
      ) {
        nearest = { gap, y, left };
      }
    };

    for (const { pos, node: each } of blocksOf(doc)) {
      const element = editor.view.nodeDOM(pos);

      if (element instanceof HTMLElement) {
        const { top, bottom, left } = element.getBoundingClientRect();
        const $pos = doc.resolve(pos);

        offer(pos, top, left);

        // Below the last one of its level.
        if ($pos.index() === $pos.parent.childCount - 1) {
          offer(pos + each.nodeSize, bottom, left);
        }

        // Around a list, for what cannot go into it.
        if ($pos.depth === 1 && $pos.index() === 0) {
          offer($pos.before(), top, left);
        }

        if ($pos.depth === 1 && $pos.index() === $pos.parent.childCount - 1) {
          offer($pos.after(), bottom, left);
        }
      }
    }

    return nearest;
  }

  #drop(editor: Editor, drag: Drag): void {
    const node = editor.state.doc.nodeAt(drag.pos);

    this.#stop();

    if (drag.active && drag.gap !== null && node !== null) {
      editor.view.dispatch(moveBlock(editor.state.tr, { pos: drag.pos, node }, drag.gap));
      editor.commands.focus();
    }
  }

  #stop(): void {
    const drag = this.#drag;

    if (drag === null) {
      return;
    }

    drag.end.abort();
    this.#drag = null;
    this.#line.hidden = true;
    this.#element.toggleAttribute('data-dragging', false);

    const editor = this.#field.editor;

    if (drag.active && editor !== null) {
      this.#hovered = null;
      editor.view.dispatch(editor.state.tr.setMeta('addToHistory', false));
    }
  }
}

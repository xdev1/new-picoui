import type { ChainedCommands, Editor } from '@tiptap/core';
import type { Node } from '@tiptap/pm/model';
import type { Transaction } from '@tiptap/pm/state';
import { NodeSelection, Selection, TextSelection } from '@tiptap/pm/state';

import type { BlockEditorBlockName } from './api.js';

export type { Block, ConvertibleName };
export {
  blockAtCursor,
  blockCommands,
  blockNameOf,
  blocksOf,
  duplicateBlock,
  isAllowedAt,
  isConvertible,
  moveBlock,
  neighborGap,
  removeBlock,
  turnInto,
};

// What the block editor's user moves as one: a node of the text's top level, or an item of a list, however deep.

/** A block of the text and its place in it. */
type Block = { readonly pos: number; readonly node: Node };

type ConvertibleName = Exclude<BlockEditorBlockName, 'horizontalRule' | 'image'>;

const isList = (node: Node): boolean => node.type.spec.group?.split(' ').includes('list') === true;

const endOf = ({ pos, node }: Block): number => pos + node.nodeSize;

/** Every block, in the text's order: an item before those in it. */
function blocksOf(doc: Node): readonly Block[] {
  const blocks: Block[] = [];

  const addItems = (list: Node, start: number): void =>
    list.forEach((item, offset) => {
      const pos = start + offset;

      blocks.push({ pos, node: item });
      item.forEach((child, inner) => isList(child) && addItems(child, pos + inner + 2));
    });

  doc.forEach((node, pos) => isList(node) ? addItems(node, pos + 1) : blocks.push({ pos, node }));

  return blocks;
}

/** The block the cursor is in, or the one that is selected. */
function blockAtCursor(selection: Selection): Block | null {
  const { $from } = selection;

  for (let depth = $from.depth; depth > 0; depth--) {
    if (depth === 1 || isList($from.node(depth - 1))) {
      const node = $from.node(depth);

      // A list as a whole is no block: its first item is.
      return isList(node) ? null : { pos: $from.before(depth), node };
    }
  }

  return selection instanceof NodeSelection ? { pos: $from.pos, node: selection.node } : null;
}

/** The kind of a block; `null`: one of an extension's. */
function blockNameOf(doc: Node, { pos, node }: Block): BlockEditorBlockName | null {
  const { parent } = doc.resolve(pos);
  const name = isList(parent) ? parent.type.name : node.type.name;

  return name === 'heading'
    ? `heading${node.attrs['level'] as 1 | 2 | 3}`
    : name in blockCommands || name === 'image'
    ? name as BlockEditorBlockName
    : null;
}

// Each of a plain paragraph; `clearNodes()` makes one of whatever is there.
const blockCommands: Readonly<Record<ConvertibleName | 'horizontalRule', (chain: ChainedCommands) => ChainedCommands>> =
  {
    paragraph: (chain) => chain.clearNodes(),
    heading1: (chain) => chain.clearNodes().setHeading({ level: 1 }),
    heading2: (chain) => chain.clearNodes().setHeading({ level: 2 }),
    heading3: (chain) => chain.clearNodes().setHeading({ level: 3 }),
    bulletList: (chain) => chain.clearNodes().toggleBulletList(),
    orderedList: (chain) => chain.clearNodes().toggleOrderedList(),
    blockquote: (chain) => chain.clearNodes().setBlockquote(),
    codeBlock: (chain) => chain.clearNodes().setCodeBlock(),
    horizontalRule: (chain) => chain.setHorizontalRule(),
  };

function isConvertible(name: string): name is ConvertibleName {
  return name in blockCommands && name !== 'horizontalRule';
}

/** Makes a block one of another kind; its text stays. */
function turnInto(editor: Editor, block: Block, name: ConvertibleName): void {
  const { doc } = editor.state;
  // Of an item only its own line, not the items in it.
  const isItem = isList(doc.resolve(block.pos).parent);
  const start = Selection.near(doc.resolve(block.pos + 1), 1).from;
  const end = isItem ? start : Selection.near(doc.resolve(endOf(block) - 1), -1).to;

  blockCommands[name](editor.chain().focus().setTextSelection({ from: start, to: end }))
    .setTextSelection(start)
    .run();
}

// What goes when a block goes: a list's last item takes the list along.
function rangeOf(doc: Node, block: Block): { from: number; to: number } {
  const $pos = doc.resolve(block.pos);

  return isList($pos.parent) && $pos.parent.childCount === 1
    ? { from: $pos.before(), to: $pos.after() }
    : { from: block.pos, to: endOf(block) };
}

/** Whether a block may go to a place: an item to one in a list, or on its own at the top level. */
function isAllowedAt(doc: Node, block: Block, gap: number): boolean {
  if (gap > block.pos && gap < endOf(block)) {
    return false;
  }

  const { parent: list } = doc.resolve(block.pos);
  const $gap = doc.resolve(gap);
  const index = $gap.index();

  return $gap.parent.canReplaceWith(index, index, block.node.type) || (isList(list) && $gap.depth === 0);
}

/** Moves a block to a place between two others; the selection in it goes along. */
function moveBlock(tr: Transaction, block: Block, gap: number): Transaction {
  const { doc, selection } = tr;
  const range = rangeOf(doc, block);

  if (!isAllowedAt(doc, block, gap) || (gap >= range.from && gap <= range.to)) {
    return tr;
  }

  const { parent: list } = doc.resolve(block.pos);
  const $gap = doc.resolve(gap);
  const isAlone = isList(list) && !isList($gap.parent);
  const content = isAlone ? list.type.create(null, block.node) : block.node;

  tr.delete(range.from, range.to);

  const target = tr.mapping.map(gap);

  tr.insert(target, content);

  const start = isAlone ? target + 1 : target;
  const isInside = selection.from >= block.pos && selection.to <= endOf(block);
  const at = (pos: number) => tr.doc.resolve(pos - block.pos + start);

  tr.setSelection(
    block.node.isAtom
      ? NodeSelection.create(tr.doc, start)
      : isInside
      ? TextSelection.between(at(selection.from), at(selection.to))
      : Selection.near(tr.doc.resolve(start + 1), 1),
  );

  return tr.scrollIntoView();
}

/** The place one block further up (`-1`) or down (`1`), beside those of its own level; `null` at the end. */
function neighborGap(doc: Node, block: Block, step: -1 | 1): number | null {
  const $pos = doc.resolve(block.pos);
  const neighbor = $pos.parent.maybeChild($pos.index() + step);

  return neighbor === null ? null : step === -1 ? block.pos - neighbor.nodeSize : endOf(block) + neighbor.nodeSize;
}

function removeBlock(tr: Transaction, block: Block): Transaction {
  const { from, to } = rangeOf(tr.doc, block);

  return tr.delete(from, to);
}

function duplicateBlock(tr: Transaction, block: Block): Transaction {
  const end = endOf(block);

  tr.insert(end, block.node);

  return tr
    .setSelection(block.node.isAtom ? NodeSelection.create(tr.doc, end) : Selection.near(tr.doc.resolve(end + 1), 1))
    .scrollIntoView();
}

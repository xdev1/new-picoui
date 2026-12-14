import type { TableContent } from '../../index.js';

export type { SlotEntry, SlotMap, SlottedContent };
export { slotsOf, slottedContent, slottedOf, watchSlots };

// How a host that renders the app's content itself (the React component) works with the table: in place of a node,
// the app's function gives a slotted content, which names a slot; the table renders that slot at the content's place
// and tells which slots it has, and the host puts its content into the table's light DOM, assigned to them. No entry
// exports any of this.

const slotted: unique symbol = Symbol('slotted');

/** Internal: the slots the table has now, by their names (`DataTableElement`'s method). */
const slotsOf: unique symbol = Symbol('slotsOf');

/** Internal: sets the listener told when the slots change (`DataTableElement`'s method); `null` ends it. */
const watchSlots: unique symbol = Symbol('watchSlots');

// The host's content at a place: the slot's name, and what the host keeps for it (opaque to the table).
type SlottedContent = { readonly [slotted]: true; readonly name: string; readonly value: unknown };

// A slot of the table: the host's value of its content, and the name of the place (a filter's, an editor's), which
// the host renders beside its content, hidden, with the id the content refers to.
type SlotEntry = { readonly value: unknown; readonly label: { id: string; text: string } | undefined };

type SlotMap = ReadonlyMap<string, SlotEntry>;

// A content that is a slot named `name`, to be given where the table takes a `TableContent`.
function slottedContent(name: string, value: unknown): TableContent {
  const content: SlottedContent = { [slotted]: true, name, value };

  return content as unknown as TableContent;
}

function slottedOf(content: unknown): SlottedContent | undefined {
  return typeof content === 'object' && content !== null && slotted in content
    ? (content as SlottedContent)
    : undefined;
}

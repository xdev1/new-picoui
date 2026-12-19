import type { BreadcrumbItem } from '../../index.js';

export type { ItemSource, ItemsOwner };
export { childItems, readItem, syncItems };

// What a breadcrumb and its item elements say to each other (no entry exports the symbols). The breadcrumb knows no
// tag: an item element is a child with `[readItem]`, and it tells its parent each change by `[syncItems]`.
const syncItems = Symbol('syncItems');

const readItem = Symbol('readItem');

type ItemsOwner = { [syncItems]: () => void };

type ItemSource = { [readItem]: () => BreadcrumbItem };

// The entries of a breadcrumb's item elements (its direct children), in their order.
function childItems(owner: HTMLElement): readonly BreadcrumbItem[] {
  const items: BreadcrumbItem[] = [];

  for (const child of owner.children) {
    if (readItem in child) {
      items.push((child as unknown as ItemSource)[readItem]());
    }
  }

  return items;
}

import type { MenuEntry } from '../../../api/common/menu.js';

export type { MenuHeader };
export { headerOf, menuHeaderSlot, withMenuHeader };

// A header on top of a menu button's menu, for this package's elements (the user's menu): what the element has in the
// menu button's slot `menu-header`. It belongs to the list of the entries, so the menu button
// knows nothing of it.

/** What a menu with a header is named by for assistive tech: the header is no item, so no key reaches it. */
type MenuHeader = { readonly label: string };

const menuHeaderSlot = 'menu-header';

const headers = new WeakMap<readonly MenuEntry[], MenuHeader>();

// The same entries as a new list, which has the header.
function withMenuHeader(entries: readonly MenuEntry[], header: MenuHeader): readonly MenuEntry[] {
  const headed = [...entries];

  headers.set(headed, header);

  return headed;
}

const headerOf = (entries: readonly MenuEntry[]): MenuHeader | undefined => headers.get(entries);

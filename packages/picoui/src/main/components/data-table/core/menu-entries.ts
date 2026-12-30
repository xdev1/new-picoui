import type { IconContent, MenuEntry, MenuItem, SubmenuItem, TableAction } from '../../../index.js';
import type { ContextMenuItem } from './actions.js';
import { textOf } from './headers.js';

export { menuEntriesOf };

// Actions as the entries of a popup menu (a context menu, an action menu's dropdown): an action an item, an action menu
// a submenu, a separator a new section. An item's text is the action's label, else its tip (an icon-only action);
// `invoke` runs an action with what it acts on.
function menuEntriesOf<Row>(
  items: readonly ContextMenuItem<Row>[],
  invoke: (action: TableAction<Row>) => void,
): MenuEntry[] {
  const sections: (MenuItem | SubmenuItem)[][] = [[]];

  for (const item of items) {
    if (item.type === 'separator') {
      sections.push([]);
    } else if (item.type === 'menu') {
      sections.at(-1)?.push({ ...lookOf(item), submenu: menuEntriesOf(item.actions, invoke) });
    } else {
      sections.at(-1)?.push({ ...lookOf(item), danger: item.danger === true, onSelect: () => invoke(item) });
    }
  }

  return sections.filter((section) => section.length > 0).map((section) => ({ items: section }));
}

function lookOf(item: {
  label?: string | (() => string) | undefined;
  tip?: string | (() => string) | undefined;
  icon?: IconContent | undefined;
}) {
  const label = item.label ?? item.tip;

  return { label: label === undefined ? '' : textOf(label), ...(item.icon === undefined ? {} : { icon: item.icon }) };
}

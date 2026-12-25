import type { ButtonVariant } from '../../../api/elements/button/button-element.js';
import type {
  ActionMenu,
  ActionSeparator,
  GeneralAction,
  RowAction,
  TableAction,
} from '../../../api/elements/data-table/data-table.js';

export type { ActionInput, ActionItem, ContextMenuItem, SelectionMode, ToolbarItem };
export {
  columnItems,
  contextMenuItems,
  defaultActionOf,
  generalToolbarItems,
  groupContextMenuItems,
  groupItems,
  pinnedToolbarItems,
  selectionModeOf,
  selectionToolbarItems,
  variantOf,
};

// How many rows the table lets the user select, from its actions (`selectionModeOf`).
type SelectionMode = 'none' | 'single' | 'multi';

// The actions and menus as the app gives them, with the separators between them.
type ActionInput<Row> = TableAction<Row> | ActionMenu<Row> | ActionSeparator;

// A separator as it is rendered: it has a key, made from its position in the list of the app (the app gives none).
type KeyedSeparator = ActionSeparator & { key: string };

// Omit that keeps the arms of a union (ActionLook has two) apart.
type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never;

type MenuView<Row> =
  & DistributiveOmit<ActionMenu<Row>, 'actions'>
  & { actions: readonly (TableAction<Row> | KeyedSeparator)[] };

// The actions and menus as they are rendered (filtered by what is visible now).
type ActionItem<Row> = TableAction<Row> | MenuView<Row>;

// The entries of the context menu of a row: actions, menus (as submenus) and the separators between the groups.
type ContextMenuItem<Row> = ActionItem<Row> | KeyedSeparator;

// What a part of the toolbar shows: actions, menus and the app's separators between them.
type ToolbarItem<Row> = ActionItem<Row> | KeyedSeparator;

function filterItems<Row>(
  items: readonly ActionInput<Row>[],
  visible: (action: TableAction<Row>) => boolean,
): readonly ActionItem<Row>[] {
  return items.flatMap((item): ActionItem<Row>[] => {
    // A separator of the app's list shows only in the toolbar and the context menu (`withSeparators`).
    if (item.type === 'separator') {
      return [];
    }

    if (item.type !== 'menu') {
      return visible(item) ? [item] : [];
    }

    const children = item.actions.map((child, index): TableAction<Row> | KeyedSeparator =>
      child.type === 'separator' ? { ...child, key: `separator-${index}` } : child
    );
    const actions = withoutUselessSeparators(children.filter((child) => child.type === 'separator' || visible(child)));

    return actions.some((child) => child.type !== 'separator') ? [{ ...item, actions }] : [];
  });
}

// What is visible of a list, with the app's separators between its items; a separator's key is its place in the
// app's list.
function withSeparators<Row>(
  items: readonly ActionInput<Row>[],
  visibleOf: (item: TableAction<Row> | ActionMenu<Row>) => readonly ActionItem<Row>[],
): ToolbarItem<Row>[] {
  return withoutUselessSeparators(
    items.flatMap((item, index): readonly ToolbarItem<Row>[] =>
      item.type === 'separator' ? [{ ...item, key: `separator-${index}` }] : visibleOf(item)
    ),
  );
}

// A separator is only shown if there is a visible action before and after it: none at the start or at the end of a
// menu or of a part of the toolbar, and only one where several follow each other.
function withoutUselessSeparators<Child extends { type: string }>(children: readonly Child[]): Child[] {
  const result: Child[] = [];

  for (const child of children) {
    if (child.type === 'separator' && (result.length === 0 || result[result.length - 1]?.type === 'separator')) {
      continue;
    }

    result.push(child);
  }

  while (result[result.length - 1]?.type === 'separator') {
    result.pop();
  }

  return result;
}

// The general actions: always shown, in the toolbar's bar and in the selection bar (after the actions on the
// selection). Not the pinned ones (below); in a menu, `pinned` does nothing. Not a menu that is among the actions on
// the selection (`selectionItems`): it has its general actions there.
function generalToolbarItems<Row>(
  items: readonly ActionInput<Row>[],
  selectionItems: readonly ToolbarItem<Row>[] = [],
): readonly ToolbarItem<Row>[] {
  const menus = new Set(selectionItems.filter((item) => item.type === 'menu').map((item) => item.key));

  return withSeparators(
    items,
    (item) =>
      isPinned(item) || (item.type === 'menu' && menus.has(item.key))
        ? []
        : filterItems([item], (action) => action.type === 'general'),
  );
}

// The pinned general actions (`pinned: true`, e.g. "Up" to the parent folder): at the very start of the bar and
// of the selection bar, in the order of the app.
function pinnedToolbarItems<Row>(items: readonly ActionInput<Row>[]): readonly GeneralAction[] {
  return items.filter(isPinned);
}

function isPinned<Row>(item: ActionInput<Row>): item is GeneralAction {
  return item.type === 'general' && item.pinned === true;
}

// The actions on the selection: in the selection bar, which replaces the toolbar's bar while rows are selected. Row
// actions (of the toolbar) for exactly one selected row, rows actions for at least one. Hidden, not disabled, otherwise.
// A menu with such actions has its general ones here too: one menu, not two with the same label.
function selectionToolbarItems<Row>(
  items: readonly ActionInput<Row>[],
  selectedCount: number,
  // The selected row, when it is exactly one (for `visible`).
  selectedRow?: Row,
): readonly ToolbarItem<Row>[] {
  const applies = (action: TableAction<Row>): boolean => {
    switch (action.type) {
      case 'general':
      case 'group':
        return false;
      case 'multiRow':
        return selectedCount >= 1;
      case 'singleRow':
        return (action.show === 'toolbar' || action.show === 'both') && selectedCount === 1
          && (selectedRow === undefined || visibleFor(action, selectedRow));
    }
  };

  return withSeparators(items, (item) =>
    filterItems([item], applies).length === 0
      ? []
      : filterItems([item], (action) => applies(action) || action.type === 'general'));
}

// Actions shown in the action column of a row (without `row`: of any row, e.g. whether there is an action column).
function columnItems<Row>(items: readonly ActionInput<Row>[], row?: Row): readonly ActionItem<Row>[] {
  return filterItems(items, (action) => {
    return action.type === 'singleRow'
      && (action.show === undefined || action.show === 'column' || action.show === 'both')
      && (row === undefined || visibleFor(action, row));
  });
}

// Whether a single-row action is there for a row (`visible`: e.g. "Open" only for folders): in the action
// column, the context menu, the selection bar and as the default action. Without `visible`: for every row.
function visibleFor<Row>(action: RowAction<Row>, row: Row): boolean {
  return action.visible?.(row) ?? true;
}

// Actions shown at the end of every group header (`groupBy`), in the action column.
function groupItems<Row>(items: readonly ActionInput<Row>[]): readonly ActionItem<Row>[] {
  return filterItems(items, (action) => action.type === 'group');
}

// The context menu of a group header: its group actions (menus as submenus), without those with `contextMenu: false`.
function groupContextMenuItems<Row>(items: readonly ActionInput<Row>[]): readonly ContextMenuItem<Row>[] {
  return filterItems(items, (action) => action.type === 'group' && action.contextMenu !== false);
}

// The context menu of a row: first the actions of the clicked row (all single-row actions, wherever else they are
// shown; only while the menu is about one row, like in the toolbar), then those of the selected rows (multi-row, only
// with a selection), then the general ones and last the menus (as submenus, with the entries that apply here). A
// separator between the groups that are present, and the app's own between two actions of a group.
function contextMenuItems<Row>(
  items: readonly ActionInput<Row>[],
  selection: SelectionMode,
  oneRow: boolean,
  // The row it is opened on (for `visible`).
  row?: Row,
): readonly ContextMenuItem<Row>[] {
  // An action with `contextMenu: false` is never there (also not inside a menu), e.g. one that does the same as another.
  const applies = (action: TableAction<Row>) =>
    action.contextMenu !== false
    && action.type !== 'group'
    && (action.type === 'general'
      || (action.type === 'singleRow'
        ? oneRow && (row === undefined || visibleFor(action, row))
        : selection === 'multi'));
  const plainOf = (type: TableAction<Row>['type']) =>
    withSeparators(items, (item) => (item.type === type && applies(item) ? [item] : []));
  const menus = filterItems(items.filter((item) => item.type === 'menu'), applies);
  const groups: readonly (readonly ContextMenuItem<Row>[])[] = [
    plainOf('singleRow'),
    plainOf('multiRow'),
    [...plainOf('general'), ...menus],
  ];

  return groups
    .filter((group) => group.length > 0)
    .flatMap((group, index): ContextMenuItem<Row>[] =>
      index === 0 ? [...group] : [{ type: 'separator', key: `group-${index}` }, ...group]
    );
}

// The variant of an action or menu. Secondary is the default.
function variantOf<Row>(item: ActionItem<Row>): ButtonVariant {
  return item.variant ?? 'secondary';
}

// The row action a double click on a row runs. The first one marked that is there for the row (`visible`) wins, the
// rest are ignored: e.g. "Open" for a folder, "Details" for a file. It counts wherever it lives, also inside a menu, and whatever its `show` says. Without `row`: the first one
// marked (whether there is a default action at all).
function defaultActionOf<Row>(items: readonly ActionInput<Row>[], row?: Row): RowAction<Row> | undefined {
  const actions = items.flatMap((item) => (item.type === 'menu' ? item.actions : [item]));

  return actions.find((action): action is RowAction<Row> =>
    action.type === 'singleRow' && action.default === true && (row === undefined || visibleFor(action, row))
  );
}

// The selection mode follows from the action definitions (never from what is visible at the moment):
// a rows action needs several selected rows, a row action in the toolbar needs one, everything else needs none.
function selectionModeOf<Row>(items: readonly ActionInput<Row>[]): SelectionMode {
  const actions = items.flatMap((item) => (item.type === 'menu' ? item.actions : [item]));

  if (actions.some((action) => action.type === 'multiRow')) {
    return 'multi';
  }

  if (actions.some((action) => action.type === 'singleRow' && (action.show === 'toolbar' || action.show === 'both'))) {
    return 'single';
  }

  return 'none';
}

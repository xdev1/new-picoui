import type { MenuEntry } from '../main/index.js';

export type { DemoView };
export { actionItems, exportItems, viewItems };

// The view menu's state: the app's (the menu shows it, a choice changes it).
type DemoView = { grid: boolean; details: boolean; sort: 'name' | 'date' | 'size' };

// A Tabler icon as a CSS image (drawn as a mask in the menu's icon color).
function icon(paths: string): string {
  const svg =
    `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'>${paths}</svg>`;

  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

const EDIT_ICON = icon('<path d=\'M4 20h4l10.5 -10.5a2.828 2.828 0 1 0 -4 -4l-10.5 10.5v4\'/>');

const COPY_ICON = icon(
  '<path d=\'M7 9.667a2.667 2.667 0 0 1 2.667 -2.667h8.666a2.667 2.667 0 0 1 2.667 2.667v8.666a2.667 2.667 0 0 1 -2.667 2.667h-8.666a2.667 2.667 0 0 1 -2.667 -2.667z\'/><path d=\'M4.012 16.737a2 2 0 0 1 -1.012 -1.737v-10c0 -1.1 .9 -2 2 -2h10c.75 0 1.158 .385 1.5 1\'/>',
);

const TRASH_ICON = icon(
  '<path d=\'M4 7l16 0\'/><path d=\'M10 11l0 6\'/><path d=\'M14 11l0 6\'/><path d=\'M5 7l1 12a2 2 0 0 0 2 2h8a2 2 0 0 0 2 -2l1 -12\'/><path d=\'M9 7v-3a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v3\'/>',
);

function actionItems(chosen: (text: string) => void): readonly MenuEntry[] {
  return [
    { label: 'Edit', icon: EDIT_ICON, shortcut: 'E', onSelect: () => chosen('Edit') },
    { label: 'Duplicate', icon: COPY_ICON, shortcut: 'Ctrl D', onSelect: () => chosen('Duplicate') },
    { label: 'Archive', disabled: true },
    { items: [{ label: 'Delete', icon: TRASH_ICON, danger: true, onSelect: () => chosen('Delete') }] },
  ];
}

function viewItems(view: DemoView, change: (view: DemoView) => void): readonly MenuEntry[] {
  return [
    {
      label: 'Show',
      items: [
        { label: 'Grid', kind: 'checkbox', checked: view.grid, onSelect: () => change({ ...view, grid: !view.grid }) },
        {
          label: 'Details',
          kind: 'checkbox',
          checked: view.details,
          onSelect: () => change({ ...view, details: !view.details }),
        },
      ],
    },
    {
      label: 'Sort by',
      items: (['name', 'date', 'size'] as const).map((sort) => ({
        label: sort[0]!.toUpperCase() + sort.slice(1),
        kind: 'radio' as const,
        checked: view.sort === sort,
        onSelect: () => change({ ...view, sort }),
      })),
    },
  ];
}

function exportItems(chosen: (text: string) => void): readonly MenuEntry[] {
  return [
    { label: 'PDF', onSelect: () => chosen('Export as PDF') },
    {
      label: 'Spreadsheet',
      submenu: [
        { label: 'Excel (.xlsx)', onSelect: () => chosen('Export as Excel') },
        { label: 'CSV', onSelect: () => chosen('Export as CSV') },
      ],
    },
  ];
}

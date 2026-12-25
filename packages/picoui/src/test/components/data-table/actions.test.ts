import { afterEach, describe, expect, it, vi } from 'vitest';

import type { MenuEntry } from '../../../main/index.js';
import { generalAction, multiRowAction, singleRowAction } from '../../../main/index.js';
import type { Person } from './fixture.js';
import { button, click, clickCell, find, inside, mountTable, peopleSource, selectedKeys, settle } from './fixture.js';

const columns = [{ key: 'name' as const }];

afterEach(() => document.body.replaceChildren());

// A right click on a row's cell; the entries the table's context menu then has.
async function contextMenuOf(table: Element, key: string): Promise<readonly MenuEntry[]> {
  const cell = find(table, `[role="row"][data-row-key="${key}"] .data-table__cell:not([data-meta])`);

  cell.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true }));
  await settle();

  return find<HTMLElement & { items: readonly MenuEntry[] }>(table, '.data-table__context-menu').items;
}

const labelsOf = (entries: readonly MenuEntry[]) =>
  entries.map((entry) => ('label' in entry ? entry.label : 'section'));

describe('row actions', () => {
  it('shows a single row action in each row and runs it with the row', async () => {
    const open = vi.fn();
    const actions = [singleRowAction<Person>('open', open, { label: 'Open', tip: 'Open' })];
    const { table } = await mountTable({ source: peopleSource().source, columns: columns, actions });

    await click(button(find(table, '[role="row"][data-row-key="p3"]'), 'Open'));

    expect(open).toHaveBeenCalledWith(expect.objectContaining({ id: 'p3' }));
    expect(selectedKeys(table)).toEqual([]);
  });

  it('leaves out a row action that is not visible for the row', async () => {
    const actions = [
      singleRowAction<Person>('open', () => {}, { label: 'Open', visible: (person) => person.city === 'Paris' }),
    ];
    const { table } = await mountTable({ source: peopleSource().source, columns: columns, actions });

    expect(find(table, '[role="row"][data-row-key="p1"]').querySelector('[data-action]')).toBeNull();
    expect(find(table, '[role="row"][data-row-key="p2"]').querySelector('[data-action]')).not.toBeNull();
  });

  it('runs the default action on a double click', async () => {
    const open = vi.fn();
    const actions = [singleRowAction<Person>('open', open, { label: 'Open', default: true })];
    const { table } = await mountTable({ source: peopleSource().source, columns: columns, actions });

    await clickCell(table, 'p4', { detail: 2 }, 'dblclick');

    expect(open).toHaveBeenCalledWith(expect.objectContaining({ id: 'p4' }));
  });

  it('shows a menu of row actions as a menu button with its entries', async () => {
    const remove = vi.fn();

    const { table } = await mountTable<Person>({
      source: peopleSource().source,
      columns: columns,
      actions: [{
        type: 'menu',
        key: 'more',
        label: 'More',
        actions: [
          singleRowAction<Person>('open', () => {}, { label: 'Open' }),
          { type: 'separator' },
          singleRowAction<Person>('delete', remove, { label: 'Delete', danger: true }),
        ],
      }],
    });

    const menu = find<HTMLElement & { items: readonly MenuEntry[] }>(
      table,
      '[role="row"][data-row-key="p2"] .data-table__row-actions [data-action="more"]',
    );

    const entries = menu.items.flatMap((entry) => ('items' in entry ? entry.items : [entry]));

    expect(labelsOf(entries)).toEqual(['Open', 'Delete']);

    const last = entries.at(-1);

    if (last !== undefined && 'onSelect' in last) {
      last.onSelect?.();
    }

    expect(remove).toHaveBeenCalledWith(expect.objectContaining({ id: 'p2' }));
  });
});

describe('a separator between actions', () => {
  const actions = [
    { type: 'separator' as const },
    generalAction('new', () => {}, { label: 'New' }),
    { type: 'separator' as const },
    { type: 'separator' as const },
    generalAction('import', () => {}, { label: 'Import' }),
    { type: 'separator' as const },
    singleRowAction<Person>('open', () => {}, { label: 'Open' }),
    multiRowAction<Person>('move', () => {}, { label: 'Move' }),
    { type: 'separator' as const },
    multiRowAction<Person>('delete', () => {}, { label: 'Delete' }),
  ];

  // The actions of a part of the toolbar, a separator as a line.
  const partOf = (table: Element, part: string) =>
    [...find(table, `.data-table__bar-group[data-part="${part}"]`).children].map((child) =>
      child.classList.contains('data-table__divider') ? '|' : child.getAttribute('data-action')
    );

  it('is a line between two actions of the toolbar, none at a start or an end', async () => {
    const { table } = await mountTable({ source: peopleSource().source, columns: columns, actions });

    expect(partOf(table, 'actions')).toEqual(['new', '|', 'import']);
    expect(find(table, '[role="row"][data-row-key="p1"]').querySelector('.data-table__divider')).toBeNull();
  });

  it('is a line between two actions on the selection', async () => {
    const { table } = await mountTable({ source: peopleSource().source, columns: columns, actions });

    await clickCell(table, 'p2');

    expect(partOf(table, 'actions')).toEqual(['move', '|', 'delete']);
    expect(partOf(table, 'general')).toEqual(['new', '|', 'import']);
  });

  it('starts a section in the context menu', async () => {
    const { table } = await mountTable({ source: peopleSource().source, columns: columns, actions });
    const entries = await contextMenuOf(table, 'p2');

    expect(entries.map((entry) => ('items' in entry ? labelsOf(entry.items) : []))).toEqual([
      ['Open'],
      ['Move'],
      ['Delete'],
      ['New'],
      ['Import'],
    ]);
  });
});

describe('the context menu', () => {
  it('has the row actions for the row under the pointer, which it selects', async () => {
    const open = vi.fn();

    const actions = [
      generalAction('new', () => {}, { label: 'New' }),
      singleRowAction<Person>('open', open, { label: 'Open', show: 'both' }),
    ];

    const { table } = await mountTable({ source: peopleSource().source, columns: columns, actions });
    const entries = await contextMenuOf(table, 'p5');
    const flat = entries.flatMap((entry) => ('items' in entry ? entry.items : [entry]));

    expect(labelsOf(flat)).toContain('Open');
    expect(selectedKeys(table)).toEqual(['p5']);
  });

  it('keeps a selection that contains the row, and offers the actions on it', async () => {
    const actions = [multiRowAction<Person>('delete', () => {}, { label: 'Delete' })];
    const { table } = await mountTable({ source: peopleSource().source, columns: columns, actions });

    await clickCell(table, 'p2');
    await clickCell(table, 'p3', { ctrlKey: true });

    const entries = await contextMenuOf(table, 'p3');
    const flat = entries.flatMap((entry) => ('items' in entry ? entry.items : [entry]));

    expect(selectedKeys(table)).toEqual(['p2', 'p3']);
    expect(labelsOf(flat)).toEqual(['Delete']);
  });

  it('is empty without actions', async () => {
    const { table } = await mountTable({ source: peopleSource().source, columns: columns });

    expect(
      inside(table).querySelector('.data-table__context-menu') === null
        || (await contextMenuOf(table, 'p1')).length === 0,
    )
      .toBe(true);
  });
});

import { afterEach, describe, expect, it, vi } from 'vitest';

import type { MenuEntry, TableActions } from '../../../main/index.js';
import { generalAction, multiRowAction, singleRowAction } from '../../../main/index.js';
import type { Person } from './fixture.js';
import {
  button,
  change,
  click,
  clickCell,
  find,
  inside,
  mountTable,
  peopleSource,
  selectedKeys,
  settle,
} from './fixture.js';

const columns = [{ key: 'name' as const }];

afterEach(() => document.body.replaceChildren());

describe('row selection', () => {
  it('has no selection without an action on rows', async () => {
    const { table } = await mountTable({ source: peopleSource().source, columns: columns });

    await clickCell(table, 'p1');

    expect(selectedKeys(table)).toEqual([]);
    expect(inside(table).querySelector('[data-select]')).toBeNull();
  });

  it('selects one row at a time with a single row action of the toolbar', async () => {
    const actions = [singleRowAction<Person>('open', () => {}, { label: 'Open', show: 'toolbar' })];
    const { table, controller } = await mountTable({ source: peopleSource().source, columns: columns, actions });

    await clickCell(table, 'p1');
    await clickCell(table, 'p3');

    expect(selectedKeys(table)).toEqual(['p3']);
    expect(controller.getSelectedRows().map((person) => person.id)).toEqual(['p3']);
  });

  it('selects several rows with a multi row action: a click, Ctrl and Shift', async () => {
    const actions = [multiRowAction<Person>('delete', () => {}, { label: 'Delete' })];
    const { table } = await mountTable({ source: peopleSource().source, columns: columns, actions });

    await clickCell(table, 'p2');
    await clickCell(table, 'p4', { ctrlKey: true });

    expect(selectedKeys(table)).toEqual(['p2', 'p4']);

    await clickCell(table, 'p6', { shiftKey: true });

    expect(selectedKeys(table)).toEqual(['p2', 'p4', 'p5', 'p6']);
  });

  it('toggles a row by its checkbox cell, and all rows of the page by the header checkbox', async () => {
    const actions = [multiRowAction<Person>('delete', () => {}, { label: 'Delete' })];
    const { table } = await mountTable({ source: peopleSource().source, columns: columns, actions }, {
      'page-size': '10',
    });

    await click(find(table, '[data-row-key="p1"] [data-select]'));
    await click(find(table, '[data-row-key="p2"] [data-select]'));

    expect(selectedKeys(table)).toEqual(['p1', 'p2']);

    const all = find<HTMLInputElement>(table, '.data-table__header-row .data-table__check');

    expect(all.indeterminate).toBe(true);

    await change(all);

    expect(selectedKeys(table)).toHaveLength(10);
    expect(all.checked).toBe(true);

    await change(all);

    expect(selectedKeys(table)).toEqual([]);
  });

  it('shows the selection bar with the actions on the selection, and runs one with the rows', async () => {
    const remove = vi.fn();
    const actions = [multiRowAction<Person>('delete', remove, { label: 'Delete' })];
    const { table } = await mountTable({ source: peopleSource().source, columns: columns, actions });

    await clickCell(table, 'p2');
    await clickCell(table, 'p3', { ctrlKey: true });

    expect(find(table, '.data-table__selection-pill').textContent).toContain('2 selected');

    await click(button(table, 'Delete'));

    expect(remove.mock.calls[0]?.[0].map((person: Person) => person.id)).toEqual(['p2', 'p3']);
  });

  it('keeps the general actions in the selection bar, after the actions on the selection', async () => {
    const add = vi.fn();
    const actions = [
      generalAction('new', add, { label: 'New' }),
      multiRowAction<Person>('delete', () => {}, { label: 'Delete' }),
    ];
    const { table } = await mountTable({ source: peopleSource().source, columns: columns, actions });

    await clickCell(table, 'p2');

    const bar = find(table, '.data-table__bar[data-mode="selection"]');
    const labels = [...bar.querySelectorAll('[data-part] *')].map((element) => element.textContent?.trim());

    expect(labels.indexOf('Delete')).toBeLessThan(labels.indexOf('New'));

    await click(button(table, 'New'));

    expect(add).toHaveBeenCalledOnce();
  });

  it('shows a menu of actions on the selection and general ones once', async () => {
    const actions: TableActions<Person> = [{
      type: 'menu',
      key: 'export',
      label: 'Export',
      actions: [
        multiRowAction<Person>('export-selected', () => {}, { label: 'Selected' }),
        { type: 'separator' },
        generalAction('export-all', () => {}, { label: 'All' }),
      ],
    }];
    const { table } = await mountTable({ source: peopleSource().source, columns: columns, actions });

    const menus = () =>
      [...table.shadowRoot!.querySelectorAll<HTMLElement & { items: readonly MenuEntry[] }>('[data-action="export"]')]
        .map(({ items }) =>
          items.flatMap((entry) => ('items' in entry ? entry.items : [entry])).map((item) => item.label)
        );

    expect(menus()).toEqual([['All']]);
    await clickCell(table, 'p2');
    expect(menus()).toEqual([['Selected', 'All']]);
  });

  it('clears the selection by the pill, by Escape and by the controller, and reports each change', async () => {
    const actions = [multiRowAction<Person>('delete', () => {}, { label: 'Delete' })];
    const { table, controller } = await mountTable({ source: peopleSource().source, columns: columns, actions });
    const listener = vi.fn();
    const stop = controller.onSelectionChange(listener);

    await clickCell(table, 'p2');

    expect(listener).toHaveBeenLastCalledWith([expect.objectContaining({ id: 'p2' })]);

    await click(find(table, '.data-table__selection-pill'));

    expect(selectedKeys(table)).toEqual([]);
    expect(listener).toHaveBeenLastCalledWith([]);

    await clickCell(table, 'p2');
    find(table, '[data-row-key="p2"]').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await settle();

    expect(selectedKeys(table)).toEqual([]);

    await clickCell(table, 'p2');
    controller.clearRowSelection();
    await settle();

    expect(selectedKeys(table)).toEqual([]);

    stop();
    const calls = listener.mock.calls.length;

    await clickCell(table, 'p3');

    expect(listener).toHaveBeenCalledTimes(calls);
  });

  it('clears the selection on another page', async () => {
    const actions = [multiRowAction<Person>('delete', () => {}, { label: 'Delete' })];
    const { table, controller } = await mountTable(
      { source: peopleSource().source, columns: columns, actions },
      { 'page-size': '10' },
    );

    await clickCell(table, 'p2');
    await click(button(table, 'Next page'));

    expect(controller.getSelectedRows()).toEqual([]);
  });
});

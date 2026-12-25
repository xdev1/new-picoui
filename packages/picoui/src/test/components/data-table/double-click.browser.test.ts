import { afterEach, describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';

import { multiRowAction, singleRowAction } from '../../../main/index.js';
import type { Person } from './fixture.js';
import { find, mountTable, peopleSource, selectedKeys, settle } from './fixture.js';

const cellOf = (table: Element, key: string) =>
  find(table, `[role="row"][data-row-key="${key}"] .data-table__cell:not([data-meta])`);

const middleOf = (element: Element) => {
  const { x, y, width, height } = element.getBoundingClientRect();

  return { x: x + width / 2, y: y + height / 2 };
};

// A table whose rows move down by `shift` pixels as soon as a row is selected, like below a bar that wraps.
async function mountMoving(shift: number) {
  const open = vi.fn<(row: Person) => void>();
  const { source, queries } = peopleSource();

  const { table, controller } = await mountTable<Person>({
    source,
    columns: [{ key: 'name', sortable: true }],
    actions: [
      singleRowAction('open', open, { label: 'Open', default: true }),
      multiRowAction('delete', () => {}, { label: 'Delete' }),
    ],
  }, { layout: 'table' });

  controller.onSelectionChange(() => {
    table.style.marginTop = `${shift}px`;
  });

  return { table, open, queries };
}

afterEach(() => {
  document.body.replaceChildren();
});

describe('A double click while the rows move', () => {
  it('opens the row of its first click, not the one below the pointer then', async () => {
    const { table, open } = await mountMoving(40);
    const start = middleOf(cellOf(table, 'p3'));

    await userEvent.dblClick(cellOf(table, 'p3'));
    await settle();

    // The rows did move: another one is where the pointer rests.
    expect(middleOf(cellOf(table, 'p3')).y).toBeGreaterThan(start.y + 30);
    expect(open.mock.calls.map(([row]) => row.id)).toEqual(['p3']);
    expect(selectedKeys(table)).toEqual(['p3']);
  });

  it('does not sort when its second click hits the header', async () => {
    const { table, open, queries } = await mountMoving(40);

    await userEvent.dblClick(cellOf(table, 'p1'));
    await settle();
    expect(open.mock.calls.map(([row]) => row.id)).toEqual(['p1']);
    expect(queries).toHaveLength(1);
  });

  it('opens the row as ever where nothing moves', async () => {
    const open = vi.fn<(row: Person) => void>();

    const { table } = await mountTable<Person>({
      source: peopleSource().source,
      columns: [{ key: 'name' }],
      actions: [singleRowAction('open', open, { label: 'Open', default: true })],
    }, { layout: 'table' });

    await userEvent.dblClick(cellOf(table, 'p2'));
    await settle();
    expect(open.mock.calls.map(([row]) => row.id)).toEqual(['p2']);
  });
});

import { afterEach, describe, expect, it, vi } from 'vitest';

import type { RowMove } from '../../../main/index.js';
import { groupAction, localSource, multiRowAction } from '../../../main/index.js';
import type { Person } from './fixture.js';
import {
  allPeople,
  button,
  change,
  click,
  find,
  inside,
  mountTable,
  peopleSource,
  placed,
  rowKeys,
  selectedKeys,
  settle,
  texts,
} from './fixture.js';

const columns = [{ key: 'name' as const }];
// The groups follow the rows' order: the source sorts by the group.
const six = [...allPeople.slice(0, 6)].sort((a, b) => a.city.localeCompare(b.city));

afterEach(() => document.body.replaceChildren());

describe('row details', () => {
  const renderDetail = (person: Person) => (person.city === 'Paris' ? `Lives in ${person.city}` : null);

  it('has a chevron only for a row with details, which shows them below the row', async () => {
    const { table } = await mountTable({ source: peopleSource().source, columns: columns, renderDetail });

    expect(inside(table).querySelector('[data-line] [data-row-key="p1"] .data-table__chevron [class*="button"]'))
      .toBeNull();
    expect(inside(table).querySelector('.data-table__detail-row')).toBeNull();

    await click(find(table, '[role="row"][data-row-key="p2"] .data-table__chevron').firstElementChild!);

    expect(texts(table, '.data-table__detail-row')).toEqual(['Lives in Paris']);

    await click(find(table, '[role="row"][data-row-key="p2"] .data-table__chevron').firstElementChild!);

    expect(inside(table).querySelector('.data-table__detail-row')).toBeNull();
  });

  it('expands and collapses all rows by the header chevron', async () => {
    const { table } = await mountTable({ source: peopleSource().source, columns: columns, renderDetail }, {
      'page-size': '10',
    });
    const all = () => find(table, '.data-table__header-row .data-table__chevron').firstElementChild!;

    await click(all());

    expect(inside(table).querySelectorAll('.data-table__detail-row')).toHaveLength(5);

    await click(all());

    expect(inside(table).querySelectorAll('.data-table__detail-row')).toHaveLength(0);
  });

  it('shows a node of the app as the details', async () => {
    const { table } = await mountTable({
      source: peopleSource().source,
      columns: columns,
      renderDetail: (person) => {
        const node = document.createElement('strong');

        node.textContent = `Details of ${person.name}`;

        return node;
      },
    });

    await click(find(table, '[role="row"][data-row-key="p1"] .data-table__chevron').firstElementChild!);

    expect(placed(table, '.data-table__detail-row', 'strong').textContent).toBe('Details of Person 01');
  });
});

describe('cells', () => {
  it('renders a cell by the column: a text or a node, kept across renders', async () => {
    const { table, controller } = await mountTable<Person>({
      source: peopleSource().source,
      columns: [
        { key: 'name', render: (person) => person.name.toUpperCase() },
        {
          key: 'city',
          render: (person) => {
            const link = document.createElement('a');

            link.textContent = person.city;

            return link;
          },
        },
      ],
      actions: [multiRowAction<Person>('delete', () => {}, { label: 'Delete' })],
    });

    const link = placed(table, '[role="row"][data-row-key="p1"]', 'a');

    expect(texts(table, '[role="row"][data-row-key="p1"] .data-table__cell:not([data-meta])').slice(0, 2))
      .toEqual(['PERSON 01', 'Berlin']);

    await click(find(table, '[data-row-key="p1"] [data-select]'));

    expect(placed(table, '[role="row"][data-row-key="p1"]', 'a')).toBe(link);
    expect(controller.getSelectedRows()).toHaveLength(1);
  });
});

describe('groups', () => {
  const grouped = () => ({ source: localSource(six, { search: [] }), columns: columns, groupBy: 'city' as const });

  it('shows a header per group with its count, in the order of the rows', async () => {
    const { table } = await mountTable<Person>(grouped());

    expect(texts(table, '.data-table__group-label')).toEqual(['Berlin', 'Paris']);
    expect(texts(table, '.data-table__group-count')).toEqual(['3', '3']);
    expect(rowKeys(table)).toEqual(['p1', 'p3', 'p5', 'p2', 'p4', 'p6']);
  });

  it('shows a group again when its rows are not together, and warns', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { table } = await mountTable<Person>({
      source: localSource(allPeople.slice(0, 3), { search: [] }),
      columns: columns,
      groupBy: 'city',
    });

    expect(texts(table, '.data-table__group-label')).toEqual(['Berlin', 'Paris', 'Berlin']);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('"Berlin"'));
    warn.mockRestore();
  });

  it('gets its groups together from a local source with `groupBy`, with their totals over all pages', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

    const { table } = await mountTable<Person>(
      { source: localSource(allPeople, { search: [], groupBy: 'city' }), columns: columns, groupBy: 'city' },
      { 'page-size': '10' },
    );

    expect(texts(table, '.data-table__group-label')).toEqual(['Berlin']);
    expect(texts(table, '.data-table__group-count')).toEqual(['10 of 15']);
    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
  });

  it('collapses and expands a group', async () => {
    const { table } = await mountTable<Person>(grouped());

    await click(find(table, '[data-group-key="Berlin"] .data-table__group-toggle'));

    expect(rowKeys(table)).toEqual(['p2', 'p4', 'p6']);

    await click(find(table, '[data-group-key="Berlin"] .data-table__group-toggle'));

    expect(rowKeys(table)).toHaveLength(6);
  });

  it('selects the rows of a group by its checkbox, with selectable-groups', async () => {
    const { table } = await mountTable<Person>(
      { ...grouped(), actions: [multiRowAction<Person>('delete', () => {}, { label: 'Delete' })] },
      { 'selectable-groups': '' },
    );

    await change(find(table, '[data-group-key="Paris"] [data-select-group] .data-table__check'));

    expect(selectedKeys(table)).toEqual(['p2', 'p4', 'p6']);
  });

  it('runs a group action with the group', async () => {
    const add = vi.fn();
    const { table } = await mountTable<Person>({
      ...grouped(),
      actions: [groupAction<Person>('add', add, { label: 'Add' })],
    });

    await click(button(find(table, '.data-table__group-row[data-group-key="Paris"]'), 'Add'));

    expect(add.mock.calls[0]?.[0]).toMatchObject({ key: 'Paris' });
    expect(add.mock.calls[0]?.[0].rows.map((person: Person) => person.id)).toEqual(['p2', 'p4', 'p6']);
  });
});

describe('reordering', () => {
  it('has a handle per row, and moves a row with Alt and an arrow key', async () => {
    const moves: RowMove<Person>[] = [];

    const { table } = await mountTable<Person>({
      source: localSource(allPeople.slice(0, 6), { search: [] }),
      columns: columns,
      reorder: (move) => void moves.push(move),
    });

    const handle = find(table, '[role="row"][data-row-key="p2"] .data-table__drag-handle');

    handle.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowDown', altKey: true, bubbles: true, cancelable: true }),
    );
    await settle();

    expect(rowKeys(table)).toEqual(['p1', 'p3', 'p2', 'p4', 'p5', 'p6']);
    expect(moves).toHaveLength(1);
    expect(moves[0]).toMatchObject({ row: { id: 'p2' }, after: { id: 'p3' }, before: { id: 'p4' } });
  });

  it('keeps a row\'s elements when it moves, so its handle moves it again', async () => {
    const { table } = await mountTable<Person>({
      source: localSource(allPeople.slice(0, 6), { search: [] }),
      columns: columns,
      reorder: () => {},
    });

    const handle = find(table, '[role="row"][data-row-key="p2"] .data-table__drag-handle');
    const down = () => {
      handle.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'ArrowDown', altKey: true, bubbles: true, cancelable: true }),
      );

      return settle();
    };

    await down();

    expect(find(table, '[role="row"][data-row-key="p2"] .data-table__drag-handle')).toBe(handle);

    await down();

    expect(rowKeys(table)).toEqual(['p1', 'p3', 'p4', 'p2', 'p5', 'p6']);
  });

  it('cannot be sorted while rows can be moved', async () => {
    const { table } = await mountTable<Person>({
      source: localSource(allPeople.slice(0, 6), { search: [] }),
      columns: [{ key: 'name', sortable: true }],
      reorder: () => {},
    });

    expect(inside(table).querySelector('.data-table__sort-button')).toBeNull();
  });
});

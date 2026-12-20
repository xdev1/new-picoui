import { act, render } from '@testing-library/react';
import type { ReactNode } from 'react';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { DataTableElement } from '../../main/index.js';
import type { TableColumns, TableController, TableControllerOptions } from '../../main/react/index.js';
import { DataTable, multiRowAction, useDataTableController, useDataTableSelection } from '../../main/react/index.js';
import type { Person } from '../components/data-table/fixture.js';
import { click, find, peopleSource, placed, rowKeys, settle, texts } from '../components/data-table/fixture.js';

const SOURCE = peopleSource().source;

type PeopleProps = Partial<TableControllerOptions<Person>> & {
  table?: Partial<Parameters<typeof DataTable<Person>>[0]>;
  onController?: (controller: TableController<Person>) => void;
};

function People({ table, onController, ...options }: PeopleProps) {
  const controller = useDataTableController<Person>({ source: SOURCE, columns: [{ key: 'name' }], ...options });

  onController?.(controller);

  return <DataTable controller={controller} {...table} />;
}

// The table of a rendered tree, its first page loaded.
async function mount(node: ReactNode) {
  const rendered = render(node);

  await act(settle);

  return { ...rendered, table: rendered.container.firstElementChild as DataTableElement };
}

// The app's content in the table's light DOM: the slots' names.
const slotsOf = (table: Element) => [...table.children].map((child) => child.slot);

afterEach(() => {
  vi.restoreAllMocks();
});

describe('DataTable', () => {
  it('shows the rows of its controller, and sets its props as the element\'s properties', async () => {
    const { table, rerender } = await mount(<People table={{ searchable: true, density: 'compact', pageSize: 10 }} />);

    expect(table.localName).toMatch(/^internal-data-table-\d+$/);
    expect(rowKeys(table)).toHaveLength(10);
    expect([table.searchable, table.density, table.pageSize]).toEqual([true, 'compact', 10]);

    rerender(<People />);
    await act(settle);

    expect([table.searchable, table.density, table.pageSize]).toEqual([false, 'normal', 25]);
  });

  it('renders a text as the table\'s own, anything else as a child in a slot of its cell', async () => {
    const columns: TableColumns<Person> = [
      { key: 'name', render: (person) => person.name.toUpperCase() },
      { key: 'age', render: (person) => person.age },
      { key: 'city', render: (person) => <a href={`#${person.city}`}>{person.city}</a> },
    ];

    const { table } = await mount(<People columns={columns} table={{ pageSize: 2 }} />);

    expect(slotsOf(table)).toEqual(['cell-city-p1', 'cell-city-p2']);
    expect(texts(table, '[role="row"][data-row-key="p1"] .data-table__cell')).toEqual(['PERSON 01', '20', 'Berlin']);
    expect(placed(table, '[role="row"][data-row-key="p1"]', 'a').getAttribute('href')).toBe('#Berlin');
  });

  it('keeps a cell\'s component from render to render, with what the app renders now', async () => {
    function Counter({ label }: { label: string }) {
      const [count, setCount] = useState(0);

      return <button type="button" onClick={() => setCount(count + 1)}>{`${label} ${count}`}</button>;
    }

    function Counters() {
      const [label, setLabel] = useState('Clicks');

      return (
        <>
          <button type="button" data-rename="" onClick={() => setLabel('Presses')}>Rename</button>
          <People columns={[{ key: 'name', render: () => <Counter label={label} /> }]} table={{ pageSize: 1 }} />
        </>
      );
    }

    const { container } = await mount(<Counters />);
    const table = container.lastElementChild as DataTableElement;
    const counter = placed<HTMLButtonElement>(table, '[role="row"][data-row-key="p1"]', 'button');

    await act(async () => counter.click());
    expect(counter.textContent).toBe('Clicks 1');

    await act(async () => {
      container.querySelector<HTMLElement>('[data-rename]')!.click();
      await settle();
    });

    expect(placed(table, '[role="row"][data-row-key="p1"]', 'button')).toBe(counter);
    expect(counter.textContent).toBe('Presses 1');
  });

  it('takes the rows\' content away with their page', async () => {
    const columns: TableColumns<Person> = [{ key: 'name', render: (person) => <b>{person.name}</b> }];
    const { table } = await mount(<People columns={columns} table={{ pageSize: 2 }} />);

    await act(() => click(find(table, '[aria-label="Next page"]')));

    expect(slotsOf(table)).toEqual(['cell-name-p3', 'cell-name-p4']);
  });

  it('renders a row\'s details, and none for a row without', async () => {
    const { table } = await mount(
      <People
        renderDetail={(person) => (person.id === 'p1' ? <em>Details of {person.name}</em> : null)}
        table={{ pageSize: 2 }}
      />,
    );

    expect(table.shadowRoot!.querySelectorAll('.data-table__chevron[data-control]')).toHaveLength(1);

    await act(() => click(find(table, '[role="row"][data-row-key="p1"] .data-table__chevron').firstElementChild!));

    expect(placed(table, '.data-table__detail-row', 'em').textContent).toBe('Details of Person 01');
  });

  it('renders an own filter\'s control, with its label beside it', async () => {
    const { table } = await mount(
      // In the table itself: jsdom has no modal dialogs.
      <People
        table={{ filterPlacement: 'table' }}
        filters={{ name: ({ labelledBy }) => <input aria-labelledby={labelledBy} /> }}
      />,
    );

    await act(() => click(find(table, '.data-table__filter-button')));

    const input = placed(table, '[data-filter-key="name"]', 'input');
    const label = document.getElementById(input.getAttribute('aria-labelledby') ?? '');

    expect([label?.textContent, label?.hidden, label?.parentElement]).toEqual(['Name', true, input.parentElement]);
  });

  it('gives the controller of the hook: the same object on every render, the table\'s remote control', async () => {
    const controllers = new Set<TableController<Person>>();
    const actions = [multiRowAction<Person>('delete', () => {}, { label: 'Delete' })];

    const { table, rerender } = await mount(
      <People actions={actions} onController={(controller) => controllers.add(controller)} />,
    );

    rerender(<People actions={actions} onController={(controller) => controllers.add(controller)} />);
    await act(() => click(find(table, '[data-row-key="p1"] [data-select]')));

    expect(controllers.size).toBe(1);
    expect([...controllers][0]!.getSelectedRows().map((person) => person.id)).toEqual(['p1']);
  });

  it('gives the selected rows as state: a render per change of the selection', async () => {
    const seen: string[] = [];

    function Selecting() {
      const controller = useDataTableController<Person>({
        source: SOURCE,
        columns: [{ key: 'name' }],
        actions: [multiRowAction<Person>('delete', () => {}, { label: 'Delete' })],
      });
      const selected = useDataTableSelection(controller);

      seen.push(selected.map((person) => person.id).join());

      return (
        <>
          <DataTable controller={controller} />
          <output>{selected.length} selected</output>
        </>
      );
    }

    const { table, container } = await mount(<Selecting />);
    const output = container.querySelector('output')!;

    expect(output.textContent).toBe('0 selected');

    await act(() => click(find(table, '[data-row-key="p1"] [data-select]')));
    await act(() => click(find(table, '[data-row-key="p2"] [data-select]')));

    expect(output.textContent).toBe('2 selected');
    expect(seen.at(-1)).toBe('p1,p2');

    const renders = seen.length;

    await act(() => click(find(table, '[data-row-key="p1"] [data-select]')));

    expect(output.textContent).toBe('1 selected');
    expect(seen.length).toBe(renders + 1);
  });

  it('frees its controller when it goes', async () => {
    const { table, unmount } = await mount(<People />);

    unmount();

    expect(table.controller).toBeNull();
  });

  it('logs no error of React', async () => {
    const error = vi.spyOn(console, 'error');

    const { table } = await mount(
      <People columns={[{ key: 'name', render: (person) => <b>{person.name}</b> }]} table={{ pageSize: 2 }} />,
    );

    await act(() => click(find(table, '[aria-label="Next page"]')));

    expect(error).not.toHaveBeenCalled();
  });
});

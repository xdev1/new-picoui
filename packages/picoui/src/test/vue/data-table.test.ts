import { afterEach, describe, expect, it, vi } from 'vitest';
import { defineComponent, h, nextTick, ref } from 'vue';

import type { DataTableElement } from '../../main/index.js';
import type { TableController, TableControllerOptions } from '../../main/vue/index.js';
import {
  Badge,
  DataTable,
  localSource,
  multiRowAction,
  useDataTableController,
  useDataTableSelection,
} from '../../main/vue/index.js';
import type { Person } from '../components/data-table/fixture.js';
import { click, find, peopleSource, placed, rowKeys, settle, texts } from '../components/data-table/fixture.js';
import { mount, unmount } from './helpers.js';

const { source } = peopleSource();

// A table of people with these options and props, its first page loaded.
async function mountTable(
  options: () => Partial<TableControllerOptions<Person>>,
  table: () => object = () => ({}),
): Promise<{ table: DataTableElement; controller: TableController<Person> }> {
  let controller: TableController<Person> | undefined;

  const People = defineComponent({
    setup() {
      const own = useDataTableController<Person>(() => ({ source, columns: [{ key: 'name' }], ...options() }));

      controller = own;

      return () => h(DataTable<Person>, { controller: own, ...table() });
    },
  });

  const element = mount<DataTableElement>(() => h(People));

  await settle();
  await nextTick();

  return { table: element, controller: controller! };
}

const slotsOf = (table: Element) => [...table.children].map((child) => child.slot);

afterEach(() => {
  vi.restoreAllMocks();
});

describe('the Vue data table', () => {
  it('shows the rows of its controller, and sets its props', async () => {
    const warn = vi.spyOn(console, 'warn');
    const compact = ref(true);
    const { table, controller } = await mountTable(
      () => ({}),
      () => (compact.value ? { searchable: true, density: 'compact', pageSize: 10 } : {}),
    );

    expect(table.localName).toMatch(/^internal-data-table-\d+$/);
    expect(rowKeys(table)).toHaveLength(10);
    expect([table.searchable, table.density]).toEqual([true, 'compact']);
    expect(table.controller).toBe(controller);

    compact.value = false;
    await nextTick();
    expect([table.searchable, table.density, table.pageSize]).toEqual([false, 'normal', 25]);
    expect(warn).not.toHaveBeenCalled();

    unmount();
    expect(table.controller).toBeNull();
  });

  it('renders a text as the table\'s own, anything else in a slot, again with its reactive state', async () => {
    const suffix = ref('!');
    const render = (person: Person) => h(Badge, null, { default: () => person.city + suffix.value });
    const { table } = await mountTable(
      () => ({
        columns: [
          { key: 'name', render: (person) => person.name.toUpperCase() },
          { key: 'age', render: (person) => person.age },
          { key: 'city', render },
        ],
      }),
      () => ({ pageSize: 2 }),
    );

    expect(slotsOf(table)).toEqual(['cell-city-p1', 'cell-city-p2']);
    expect(texts(table, '[role="row"][data-row-key="p1"] .data-table__cell')).toEqual(['PERSON 01', '20', 'Berlin!']);

    suffix.value = '?';
    await nextTick();
    expect(texts(table, '[role="row"][data-row-key="p1"] .data-table__cell')[2]).toBe('Berlin?');
  });

  it('takes other parts when the state its function reads changes, and keeps a cell\'s component', async () => {
    const label = ref('Clicks');
    const Counter = defineComponent({
      props: { label: String },
      setup(props) {
        const count = ref(0);

        return () => h('button', { onClick: () => count.value++ }, `${props.label} ${count.value}`);
      },
    });
    const { table } = await mountTable(
      () => {
        const text = label.value;

        return { columns: [{ key: 'name', render: () => h(Counter, { label: text }) }] };
      },
      () => ({ pageSize: 1 }),
    );
    const counter = placed<HTMLButtonElement>(table, '[role="row"][data-row-key="p1"]', 'button');

    counter.click();
    await nextTick();
    expect(counter.textContent).toBe('Clicks 1');

    label.value = 'Presses';
    await settle();
    await nextTick();
    expect(placed(table, '[role="row"][data-row-key="p1"]', 'button')).toBe(counter);
    expect(counter.textContent).toBe('Presses 1');
  });

  it('loads from a new source by a reload right after the change', async () => {
    const people = ref<Person[]>([{ id: 'a', name: 'Ada', age: 1, city: 'London' } as Person]);
    const { table, controller } = await mountTable(() => ({ source: localSource(people.value, { search: [] }) }));

    expect(rowKeys(table)).toEqual(['a']);
    people.value = [...people.value, { id: 'b', name: 'Bob', age: 2, city: 'Rome' } as Person];
    controller.reload();
    await settle();
    expect(rowKeys(table)).toEqual(['a', 'b']);
  });

  it('takes the rows\' content away with their page', async () => {
    const { table } = await mountTable(
      () => ({ columns: [{ key: 'name', render: (person) => h('b', person.name) }] }),
      () => ({ pageSize: 2 }),
    );

    click(find(table, '[aria-label="Next page"]'));
    await settle();
    await nextTick();
    expect(slotsOf(table)).toEqual(['cell-name-p3', 'cell-name-p4']);
  });

  it('renders a column\'s cells by its slot, in place of `render`, and follows slots that come, change and go', async () => {
    const warn = vi.spyOn(console, 'warn');
    const suffix = ref('!');
    const look = ref<'b' | 'i' | undefined>('b');
    const People = defineComponent(() => {
      const controller = useDataTableController<Person>({
        source,
        columns: [{ key: 'name' }, { header: 'More', columns: [{ key: 'city', render: () => 'by render' }] }],
      });

      return () => {
        const tag = look.value;

        return h(
          DataTable<Person>,
          { controller, pageSize: 1 },
          tag === undefined ? {} : { 'cell-city': ({ row }: { row: Person }) => [h(tag, row.city + suffix.value)] },
        );
      };
    });

    const table = mount<DataTableElement>(() => h(People));
    const cell = () => texts(table, '[role="row"][data-row-key="p1"] .data-table__cell')[1];
    const settled = async () => {
      await nextTick();
      await settle();
      await nextTick();
    };

    await settled();
    expect(cell()).toBe('Berlin!');
    expect(table.querySelector('b')).not.toBeNull();

    suffix.value = '?';
    await nextTick();
    expect(cell()).toBe('Berlin?');

    look.value = 'i';
    await settled();
    expect(table.querySelector('i')!.textContent).toBe('Berlin?');

    look.value = undefined;
    await settled();
    expect(cell()).toBe('by render');
    expect(table.childElementCount).toBe(0);

    look.value = 'b';
    await settled();
    expect(cell()).toBe('Berlin?');
    expect(warn).not.toHaveBeenCalled();
  });

  it('gives the selected rows as a ref that follows the selection', async () => {
    const People = defineComponent({
      setup() {
        const controller = useDataTableController<Person>({
          source,
          columns: [{ key: 'name' }],
          actions: [multiRowAction<Person>('delete', () => {}, { label: 'Delete' })],
        });
        const selected = useDataTableSelection(controller);

        return () => h('div', [h(DataTable<Person>, { controller }), h('output', `${selected.value.length} selected`)]);
      },
    });

    const root = mount<HTMLElement>(() => h(People));
    const table = root.firstElementChild as DataTableElement;
    const output = root.querySelector('output')!;

    await settle();
    await nextTick();
    expect(output.textContent).toBe('0 selected');

    click(find(table, '[data-row-key="p1"] [data-select]'));
    click(find(table, '[data-row-key="p2"] [data-select]'));
    await nextTick();
    expect(output.textContent).toBe('2 selected');

    click(find(table, '[data-row-key="p1"] [data-select]'));
    await nextTick();
    expect(output.textContent).toBe('1 selected');
  });
});

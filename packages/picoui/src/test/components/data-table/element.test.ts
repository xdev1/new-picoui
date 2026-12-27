import { afterEach, describe, expect, it } from 'vitest';

import type { DataTableElement, I18nAdapter, MenuItem, MenuSection } from '../../../main/index.js';
import {
  createDataTableController,
  multiRowAction,
  selectFilter,
  singleRowAction,
  textFilter,
} from '../../../main/index.js';
import type { Person } from './fixture.js';
import { allPeople, button, click, find, inside, mountTable, peopleSource, rowKeys, settle, texts } from './fixture.js';

const columns = [{ key: 'name' as const }, { key: 'city' as const }];

afterEach(() => document.body.replaceChildren());

describe('the element', () => {
  it('renders nothing without a controller', async () => {
    const table = document.createElement('test-data-table') as DataTableElement;

    document.body.append(table);
    await settle();

    expect(table.controller).toBeNull();
    expect(inside(table).querySelector('.data-table')).toBeNull();
  });

  it('takes only a controller of createDataTableController(), used by one element', async () => {
    const { controller } = await mountTable({ source: peopleSource().source, columns: columns });
    const other = document.createElement('test-data-table') as DataTableElement;

    expect(() => {
      other.controller = {} as never;
    }).toThrow(TypeError);

    expect(() => {
      other.controller = controller;
    }).toThrow(/another/);
  });

  it('loads when connected, stops when removed, and loads again when put back', async () => {
    const { source, queries } = peopleSource();
    const { table } = await mountTable({ source, columns: columns });

    table.remove();
    await settle();

    expect(queries).toHaveLength(1);

    document.body.append(table);
    await settle();

    expect(queries).toHaveLength(2);
    expect(rowKeys(table)).toHaveLength(25);
  });

  it('shows another controller\'s table, and none for null', async () => {
    const { table } = await mountTable({ source: peopleSource().source, columns: columns });

    table.controller = createDataTableController({ source: peopleSource().source, columns: [{ key: 'age' }] });
    await settle();

    expect(texts(table, '[role="columnheader"]')).toEqual(['Age']);

    table.controller = null;
    await settle();

    expect(inside(table).querySelector('.data-table')).toBeNull();
  });

  it('takes other parts by the controller\'s update(), without a reset or a new load', async () => {
    const { source, queries } = peopleSource();

    const { table, controller } = await mountTable<Person>({
      source,
      columns: [{ key: 'name', sortable: true }],
      actions: [multiRowAction<Person>('delete', () => {}, { label: 'Delete' })],
    }, { 'page-size': '10' });

    await click(button(table, 'Next page'));
    await click(find(table, '[data-row-key="p12"] [data-select]'));

    controller.update({
      columns: [{ key: 'name', sortable: true, render: (person) => person.name.toUpperCase() }, { key: 'city' }],
      title: 'People',
      actions: undefined,
    });
    await settle();

    expect(texts(table, '[role="columnheader"][data-column-key]')).toEqual(['Name', 'City']);
    expect(texts(table, '[role="row"][data-row-key="p11"] .data-table__cell:not([data-meta])').slice(0, 2))
      .toEqual(['PERSON 11', 'Berlin']);
    expect(find(table, '.data-table__title').textContent).toContain('People');
    expect(queries).toHaveLength(2);
    expect(controller.getSelectedRows().map((person) => person.id)).toEqual(['p12']);
    expect(find(table, '[aria-current="page"]').textContent).toBe('2');
  });

  it('asks a new source of update() from the next load on', async () => {
    const first = peopleSource();
    const second = peopleSource(allPeople.slice(20));
    const { table, controller } = await mountTable<Person>({ source: first.source, columns: columns });

    controller.update({ source: second.source });
    await settle();

    expect(second.queries).toHaveLength(0);
    expect(rowKeys(table)[0]).toBe('p1');

    controller.reload();
    await settle();

    expect(rowKeys(table)[0]).toBe('p21');
  });

  it('drops a filter that update() no longer defines, with a load', async () => {
    const { source, queries } = peopleSource();

    const { table, controller } = await mountTable<Person>({
      source,
      columns: columns,
      filters: { name: textFilter(), city: selectFilter({ options: ['Berlin', 'Paris'] }) },
      defaultFilters: { name: { text: 'Person 1', match: 'contains' }, city: ['Paris'] },
    });

    controller.update({ filters: { name: textFilter() } });
    await settle();

    expect(queries.at(-1)).toMatchObject({ filters: { name: { text: 'Person 1' } } });
    expect(queries.at(-1)).not.toHaveProperty('filters.city');
    expect(texts(table, '.data-table__pill-label')).toEqual(['Name:']);
  });

  it('reflects its settings as attributes, with defaults for missing and invalid ones', async () => {
    const { table } = await mountTable({ source: peopleSource().source, columns: columns }, { density: 'nonsense' });

    expect(table.density).toBe('normal');
    expect(table.pageSize).toBe(25);
    expect(table.striped).toBe(false);

    table.density = 'compact';
    table.striped = true;
    table.pageSize = 10;
    await settle();

    expect(table.getAttribute('density')).toBe('compact');
    expect(table.hasAttribute('striped')).toBe(true);
    expect(table.getAttribute('page-size')).toBe('10');
    expect(find(table, '.data-table').dataset['density']).toBe('compact');
    expect(rowKeys(table)).toHaveLength(10);
  });

  it('refuses a page size that is no positive integer', async () => {
    const { table } = await mountTable({ source: peopleSource().source, columns: columns });

    expect(() => {
      table.pageSize = 0;
    }).toThrow(RangeError);

    expect(() => {
      table.pageSize = 2.5;
    }).toThrow(RangeError);
  });

  it('shows cards with layout="cards": a card per row, a label per value', async () => {
    const { table } = await mountTable({ source: peopleSource().source, columns: columns }, {
      layout: 'cards',
      'page-size': '5',
    });

    expect(inside(table).querySelectorAll('.data-table__card')).toHaveLength(5);
    expect(texts(table, '.data-table__card[data-row-key="p1"] .data-table__card-label')).toEqual(['Name', 'City']);
    expect(texts(table, '.data-table__card[data-row-key="p1"] .data-table__card-value')).toEqual([
      'Person 01',
      'Berlin',
    ]);
    expect(inside(table).querySelector('[role="columnheader"]')).toBeNull();
  });

  it('a card has no line for an empty text, and a bar of its actions alone is its last line', async () => {
    const people = [{ ...allPeople[0]!, city: '' }, allPeople[1]!];

    const { table } = await mountTable<Person>({
      source: peopleSource(people).source,
      columns: columns,
      actions: [singleRowAction<Person>('edit', () => {}, { label: 'Edit' })],
    }, { layout: 'cards' });

    expect(texts(table, '.data-table__card[data-row-key="p1"] .data-table__card-label')).toEqual(['Name']);
    expect(texts(table, '.data-table__card[data-row-key="p2"] .data-table__card-label')).toEqual(['Name', 'City']);

    const card = find(table, '.data-table__card[data-row-key="p2"]');

    expect(card.lastElementChild?.matches('.data-table__card-bar[data-actions-only]')).toBe(true);
    expect(card.querySelectorAll('.data-table__card-bar')).toHaveLength(1);
  });

  it('a card is an entry of a list once a column names its place in it: no labels, the actions behind one menu', async () => {
    const people = [{ ...allPeople[0]!, city: '' }, allPeople[1]!];
    const edited: string[] = [];

    const { table } = await mountTable<Person>({
      source: peopleSource(people).source,
      columns: [{ key: 'name', card: 'title' }, { key: 'city', card: 'detail' }, { key: 'id' }],
      actions: [
        singleRowAction<Person>('edit', (person) => edited.push(person.id), { label: 'Edit' }),
        singleRowAction<Person>('remove', () => {}, { label: 'Remove', danger: true }),
      ],
    }, { layout: 'cards' });

    const card = find(table, '.data-table__card[data-row-key="p2"]');

    expect(card.matches('[data-list]')).toBe(true);
    expect(texts(table, '.data-table__card[data-row-key="p2"] .data-table__card-title')).toEqual(['Person 02']);
    expect(texts(table, '.data-table__card[data-row-key="p2"] .data-table__card-detail-item')).toEqual([
      people[1]!.city,
    ]);

    // A column without a place keeps its label; an empty value has no line.
    expect(texts(table, '.data-table__card[data-row-key="p2"] .data-table__card-label')).toEqual(['Id']);
    expect(inside(table).querySelector('.data-table__card[data-row-key="p1"] .data-table__card-details')).toBeNull();

    const menu = card.querySelector<HTMLElement & { items: readonly MenuSection[] }>('.data-table__card-menu')!;

    expect(menu.getAttribute('aria-label')).toBe('Actions');
    expect(card.querySelectorAll('.data-table__action')).toHaveLength(0);
    expect(menu.items[0]!.items.map((item) => item.label)).toEqual(['Edit', 'Remove']);

    (menu.items[0]!.items[0] as MenuItem).onSelect!();
    expect(edited).toEqual(['p2']);
  });

  it('a card of a list with one action shows that action itself', async () => {
    const { table } = await mountTable<Person>({
      source: peopleSource().source,
      columns: [{ key: 'name', card: 'title' }],
      actions: [singleRowAction<Person>('edit', () => {}, { label: 'Edit' })],
    }, { layout: 'cards' });

    const card = find(table, '.data-table__card[data-row-key="p1"]');

    expect(card.querySelector('.data-table__card-menu')).toBeNull();
    expect(card.querySelectorAll('.data-table__card-end .data-table__action')).toHaveLength(1);
  });

  it('builds its controls from this package\'s elements under internal tags', async () => {
    const { table } = await mountTable<Person>({
      source: peopleSource().source,
      columns: columns,
      actions: [multiRowAction<Person>('delete', () => {}, { label: 'Delete' })],
    }, { searchable: '' });

    expect(find(table, '.data-table__pagination').localName).toMatch(/^internal-data-table-pagination-\d+$/);
    expect(button(table, 'Next page').localName).toMatch(/^internal-pagination-button-\d+$/);
    expect(find(table, '.data-table__search').localName).toMatch(/^internal-data-table-text-field-\d+$/);
    expect(find(table, '.data-table__check').localName).toMatch(/^internal-data-table-checkbox-\d+$/);
  });
});

describe('texts', () => {
  it('are English without a provider', async () => {
    const { table } = await mountTable({ source: peopleSource([]).source, columns: columns }, { searchable: '' });

    expect(find<HTMLInputElement>(table, '.data-table__search').placeholder).toBe('Search');
  });

  it('come from the nearest provider\'s adapter, and follow its changes', async () => {
    if (customElements.get('test-table-provider') === undefined) {
      const { AppRootElement } = await import('../../../main/index.js');

      customElements.define('test-table-provider', class extends AppRootElement {});
    }

    let language = 'de';
    const listeners = new Set<() => void>();

    const i18n: I18nAdapter = {
      currentLocale: () => language,
      translate: (namespace, key) =>
        namespace === 'ui' && key === 'tableSearchPlaceholder' && language === 'de' ? 'Suchen' : null,
      onChange: (listener) => {
        listeners.add(listener);

        return () => listeners.delete(listener);
      },
    };

    const provider = document.createElement('test-table-provider') as HTMLElement & { i18n: I18nAdapter | null };
    const table = document.createElement('test-data-table') as DataTableElement;

    provider.i18n = i18n;
    table.setAttribute('searchable', '');
    table.controller = createDataTableController({ source: peopleSource().source, columns: columns });
    provider.append(table);
    document.body.append(provider);
    await settle();

    expect(find<HTMLInputElement>(table, '.data-table__search').placeholder).toBe('Suchen');

    language = 'en';
    listeners.forEach((listener) => listener());
    await settle();

    expect(find<HTMLInputElement>(table, '.data-table__search').placeholder).toBe('Search');
  });
});

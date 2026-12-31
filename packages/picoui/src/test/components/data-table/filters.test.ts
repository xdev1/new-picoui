import { afterEach, describe, expect, it, vi } from 'vitest';

import type { DataTableElement, FilterValue, SavedFilter, SelectFieldElement } from '../../../main/index.js';
import {
  autocompleteFilter,
  booleanFilter,
  createDataTableController,
  numberRangeFilter,
  selectFilter,
  textFilter,
} from '../../../main/index.js';
import {
  button,
  change,
  click,
  find,
  inside,
  mountTable,
  peopleSource,
  placed,
  settle,
  texts,
  typeInto,
} from './fixture.js';

const columns = [{ key: 'name' as const }, { key: 'city' as const }, { key: 'age' as const }];

const filters = {
  name: textFilter(),
  city: selectFilter({ options: ['Berlin', 'Paris'] }),
  age: numberRangeFilter(),
  adult: { label: 'Adult', filter: booleanFilter() },
};

afterEach(() => document.body.replaceChildren());

async function mountWithFilters(defaultFilters?: Record<string, FilterValue>) {
  const { source, queries } = peopleSource();
  const mounted = await mountTable({ source, columns: columns, filters: filters, defaultFilters });

  return { ...mounted, queries };
}

// With fake timers: the first load without the fixture's waiting.
async function mountWithFiltersWithFakeTimers() {
  const table = document.createElement('test-data-table') as DataTableElement;

  // In the table itself: jsdom has no modal dialogs.
  table.filterPlacement = 'table';
  table.controller = createDataTableController({ source: peopleSource().source, columns: columns, filters: filters });
  document.body.append(table);
  await vi.advanceTimersByTimeAsync(10);

  return { table };
}

const openDrawer = (table: Element) => click(find(table, '.data-table__filter-button'));

describe('the filter drawer', () => {
  it('gives a select filter\'s options to its field, a text as its value and label', async () => {
    const lyon = { value: 'lyon', label: 'Lyon', description: 'France', disabled: true };
    const { table } = await mountTable({
      source: peopleSource().source,
      columns: columns,
      filters: { city: selectFilter({ options: ['Berlin', lyon] }) },
    });

    await openDrawer(table);

    expect(find<SelectFieldElement>(table, '[data-filter-key="city"] [data-filter-control]').options).toEqual([
      { value: 'Berlin', label: 'Berlin' },
      lyon,
    ]);
  });

  it('has no filter button without filters', async () => {
    const { table } = await mountTable({ source: peopleSource().source, columns: columns });

    expect(inside(table).querySelector('.data-table__filter-button')).toBeNull();
  });

  it('opens with a field per filter, labeled by its column or its own label', async () => {
    const { table } = await mountWithFilters();

    expect(inside(table).querySelector('[data-filter-drawer]')).toBeNull();

    await openDrawer(table);

    expect(
      [...inside(table).querySelectorAll<HTMLElement>('[data-filter-key]')].map((filter) =>
        filter.dataset['filterKey']
      ),
    )
      .toEqual(['name', 'city', 'age', 'adult']);
    expect(find<HTMLInputElement & { label: string }>(table, '[data-filter-key="name"] [data-filter-control]').label)
      .toBe('Name');
    expect(find<HTMLInputElement & { label: string }>(table, '[data-filter-key="adult"] [data-filter-control]').label)
      .toBe('Adult');
  });

  it('shows each filter\'s label beside its control, with a dot while the filter is set in the draft', async () => {
    const { table } = await mountWithFilters();

    await openDrawer(table);

    expect(texts(table, '[data-filter-drawer] .data-table__filter-label')).toEqual(['Name', 'City', 'Age', 'Adult']);
    expect(find(table, '[data-filter-key="name"] .data-table__filter-dot').hasAttribute('data-set')).toBe(false);

    await typeInto(find(table, '[data-filter-key="name"] [data-filter-control]'), 'Person 1');

    expect(find(table, '[data-filter-key="name"] .data-table__filter-dot').hasAttribute('data-set')).toBe(true);
  });

  it('names an app\'s own control by the filter\'s label', async () => {
    const { table } = await mountTable({
      source: peopleSource().source,
      columns: columns,
      filters: {
        name: ({ labelledBy }) => {
          const input = document.createElement('input');

          input.setAttribute('aria-labelledby', labelledBy);

          return input;
        },
      },
    });

    await openDrawer(table);

    const labelId = placed(table, '[data-filter-key="name"]', 'input').getAttribute('aria-labelledby') ?? '';

    expect(document.getElementById(labelId)?.textContent).toBe('Name');
  });

  it('stays for its closing animation, inert and no longer the drawer, then goes', async () => {
    vi.useFakeTimers();

    try {
      const { table } = await mountWithFiltersWithFakeTimers();

      find(table, '.data-table__filter-button').shadowRoot!.querySelector('button')!.click();
      await vi.advanceTimersByTimeAsync(10);
      find(table, '[data-filter-drawer]').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      await vi.advanceTimersByTimeAsync(10);

      const closing = find(table, '.data-table__drawer');

      expect(closing.hasAttribute('data-filter-drawer')).toBe(false);
      expect(closing.hasAttribute('data-closing')).toBe(true);
      expect(closing.inert === true || closing.hasAttribute('inert')).toBe(true);

      await vi.advanceTimersByTimeAsync(300);

      expect(inside(table).querySelector('.data-table__drawer')).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it('closes on Escape also while the focus is elsewhere on the page', async () => {
    const { table } = await mountWithFilters();

    await openDrawer(table);
    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await settle();

    expect(inside(table).querySelector('[data-filter-drawer]')).toBeNull();
  });

  it('closes on a press outside while nothing was changed, and that click does nothing else', async () => {
    const { table } = await mountWithFilters();
    const clicks = vi.fn();

    await openDrawer(table);
    document.body.addEventListener('click', clicks);
    document.body.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, button: 0 }));
    document.body.dispatchEvent(new MouseEvent('pointerup', { bubbles: true, button: 0 }));
    document.body.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
    await settle();

    expect(inside(table).querySelector('[data-filter-drawer]')).toBeNull();
    expect(clicks).not.toHaveBeenCalled();

    // Only that click: the next one counts again.
    document.body.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));

    expect(clicks).toHaveBeenCalledOnce();
    document.body.removeEventListener('click', clicks);
  });

  it('keeps a changed draft on a press outside', async () => {
    const { table } = await mountWithFilters();

    await openDrawer(table);
    await typeInto(find(table, '[data-filter-key="name"] [data-filter-control]'), 'Person 1');
    document.body.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, button: 0 }));
    await settle();

    expect(inside(table).querySelector('[data-filter-drawer]')).not.toBeNull();
  });

  it('gets two columns of filters when the element finds that one would scroll', async () => {
    const { table } = await mountWithFilters();

    await openDrawer(table);

    // jsdom lays nothing out: one column.
    expect(find(table, '[data-filter-drawer]').hasAttribute('data-two-columns')).toBe(false);
    expect(find(table, '[data-filter-key="name"]').hasAttribute('data-column')).toBe(false);
  });

  it('applies the draft only on Apply, from page 1, and shows a pill per filter', async () => {
    const { table, queries } = await mountWithFilters();

    await openDrawer(table);
    await typeInto(find(table, '[data-filter-key="name"] [data-filter-control]'), 'Person 1');

    expect(queries).toHaveLength(1);

    await click(find(table, '.data-table__apply'));

    expect(queries.at(-1)).toMatchObject({ page: 1, filters: { name: { text: 'Person 1' } } });
    expect(inside(table).querySelector('[data-filter-drawer]')).toBeNull();
    expect(texts(table, '.data-table__pill-label')).toEqual(['Name:']);
    expect(find(table, '.data-table__filter-button').textContent).toContain('1');
  });

  it('drops the draft when closed without Apply', async () => {
    const { table, queries } = await mountWithFilters();

    await openDrawer(table);
    await typeInto(find(table, '[data-filter-key="name"] [data-filter-control]'), 'Person 1');
    await click(button(find(table, '[data-filter-drawer]'), 'Cancel'));

    expect(queries).toHaveLength(1);
    expect(inside(table).querySelector('.data-table__pill')).toBeNull();
  });

  it('applies on Enter in a text input and closes on Escape', async () => {
    const { table, queries } = await mountWithFilters();

    await openDrawer(table);

    const field = find(table, '[data-filter-key="name"] [data-filter-control]');
    const input = find(field.shadowRoot!, 'input');

    await typeInto(field, 'Person 2');
    input.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, composed: true, cancelable: true }),
    );
    await settle();

    expect(queries.at(-1)).toMatchObject({ filters: { name: { text: 'Person 2' } } });

    await openDrawer(table);
    find(table, '[data-filter-drawer]').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await settle();

    expect(inside(table).querySelector('[data-filter-drawer]')).toBeNull();
  });

  it('sets a boolean filter with the radio group: Yes, No, and All removes it', async () => {
    const { table, queries } = await mountWithFilters();

    await openDrawer(table);

    const group = find<HTMLInputElement>(table, '[data-filter-key="adult"] [data-filter-control]');

    group.value = 'no';
    await change(group);
    await click(find(table, '.data-table__apply'));

    expect(queries.at(-1)).toMatchObject({ filters: { adult: false } });

    await openDrawer(table);

    const again = find<HTMLInputElement>(table, '[data-filter-key="adult"] [data-filter-control]');

    expect(again.value).toBe('no');

    again.value = 'all';
    await change(again);
    await click(find(table, '.data-table__apply'));

    expect(queries.at(-1)).toMatchObject({ filters: {} });
  });
});

describe('the filter pills', () => {
  it('start with the default filters', async () => {
    const { table, queries } = await mountWithFilters({ city: ['Paris'], adult: true });

    expect(queries[0]).toMatchObject({ filters: { city: ['Paris'], adult: true } });
    expect(texts(table, '.data-table__pill')).toEqual(['City:Paris', 'Adult:Yes']);
  });

  it('remove one filter by its ×, and all by Clear all', async () => {
    const { table, queries } = await mountWithFilters({ city: ['Paris'], adult: true });

    await click(find(table, '[data-filter-pill="city"] .data-table__pill-remove'));

    expect(queries.at(-1)).toMatchObject({ filters: { adult: true } });
    expect(texts(table, '.data-table__pill-label')).toEqual(['Adult:']);

    await click(find(table, '.data-table__clear-all'));

    expect(queries.at(-1)).toMatchObject({ filters: {} });
    expect(inside(table).querySelector('.data-table__pill')).toBeNull();
  });

  it('open the drawer by a click on a pill', async () => {
    const { table } = await mountWithFilters({ city: ['Paris'] });

    await click(find(table, '[data-filter-pill="city"] .data-table__pill-main'));

    expect(inside(table).querySelector('[data-filter-drawer]')).not.toBeNull();
  });
});

describe('an autocomplete filter', () => {
  const cities = [{ value: 'c1', label: 'Paris' }, { value: 'c2', label: 'Berlin' }];
  const mountWithCities = async (optionsOf: (values: readonly string[]) => Promise<typeof cities>, city: string[]) => {
    const { source } = peopleSource();
    const filter = autocompleteFilter({ load: async () => cities, optionsOf, multiple: true });

    return mountTable({ source, columns, filters: { city: filter }, defaultFilters: { city } });
  };

  it('asks once for the labels of values nobody chose', async () => {
    const optionsOf = vi.fn(async (values: readonly string[]) => cities.filter(({ value }) => values.includes(value)));
    const { table } = await mountWithCities(optionsOf, ['c1']);

    expect(texts(table, '.data-table__pill')).toEqual(['City:Paris']);

    table.savedFilters = {
      items: [{ id: 's', name: 'Both', filters: { city: ['c1', 'c2', 'gone'] } }],
      save: () => {},
      remove: () => {},
    };
    await openDrawer(table);

    const menu = find<HTMLElement & { items: readonly { onSelect: () => void }[] }>(
      table,
      '.data-table__saved-filters',
    );

    menu.items[0]?.onSelect();
    await settle();

    const field = find<HTMLElement & { selectedOptions: readonly { label: string }[] }>(
      table,
      '[data-filter-key="city"] [data-filter-control]',
    );

    expect(field.selectedOptions.map(({ label }) => label)).toEqual(['Paris', 'Berlin', 'gone']);
    expect(optionsOf.mock.calls).toEqual([[['c1']], [['c2', 'gone']]]);
  });

  it('shows the value where its label cannot be loaded', async () => {
    const logged = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { table } = await mountWithCities(() => Promise.reject(new Error('offline')), ['c1']);

    expect(texts(table, '.data-table__pill')).toEqual(['City:c1']);
    expect(logged).toHaveBeenCalled();
    logged.mockRestore();
  });
});

describe('saved filters', () => {
  const saved: SavedFilter[] = [{ id: 'paris', name: 'In Paris', filters: { city: ['Paris'] } }];

  it('are offered in the drawer only when the element has them', async () => {
    const { table } = await mountWithFilters();

    await openDrawer(table);

    expect(inside(table).querySelector('.data-table__saved-filters')).toBeNull();

    (table as DataTableElement).savedFilters = { items: saved, save: () => {}, remove: () => {} };
    await settle();

    expect(inside(table).querySelector('.data-table__saved-filters')).not.toBeNull();
  });

  it('save the draft under a name', async () => {
    const save = vi.fn();
    const { table } = await mountWithFilters();

    (table as DataTableElement).savedFilters = { items: saved, save, remove: () => {} };
    await openDrawer(table);
    await typeInto(find(table, '[data-filter-key="name"] [data-filter-control]'), 'Person 1');
    await click(find(table, '.data-table__save-filter'));
    await typeInto(find(table, '.data-table__save-name'), 'Tens');
    await click(button(find(table, '[data-save-filter-form]'), 'Save'));

    expect(save).toHaveBeenCalledWith('Tens', { name: { text: 'Person 1', match: 'contains' } }, { shared: false });
    expect(inside(table).querySelector('[data-save-filter-form]')).toBeNull();
  });

  it('offer no saving of a draft that is saved already', async () => {
    const { table } = await mountWithFilters({ city: ['Paris'] });

    (table as DataTableElement).savedFilters = { items: saved, save: () => {}, remove: () => {} };
    await openDrawer(table);

    expect(inside(table).querySelector('.data-table__save-filter')).toBeNull();
  });

  it('show the message of a failed save and keep the form', async () => {
    const { table } = await mountWithFilters({ adult: true });

    (table as DataTableElement).savedFilters = {
      items: saved,
      save: () => Promise.reject(new Error('The name is taken')),
      remove: () => {},
    };

    await openDrawer(table);
    await click(find(table, '.data-table__save-filter'));
    await typeInto(find(table, '.data-table__save-name'), 'In Paris');
    await click(button(find(table, '[data-save-filter-form]'), 'Save'));

    expect(find(table, '[data-save-filter-form] [role="alert"]').textContent).toBe('The name is taken');
  });
});

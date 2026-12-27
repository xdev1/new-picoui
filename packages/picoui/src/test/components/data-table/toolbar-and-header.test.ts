import { afterEach, describe, expect, it, vi } from 'vitest';

import type { ButtonElement, DataTableElement, RowLoader } from '../../../main/index.js';
import { createDataTableController, generalAction, singleRowAction } from '../../../main/index.js';
import type { Person } from './fixture.js';
import {
  allPeople,
  button,
  click,
  find,
  inside,
  mountTable,
  peopleSource,
  rowKeys,
  settle,
  texts,
  typeInto,
} from './fixture.js';

afterEach(() => document.body.replaceChildren());

describe('the header', () => {
  it('sorts by a sortable column: ascending, then descending, and back', async () => {
    const { source, queries } = peopleSource();
    const { table } = await mountTable({ source, columns: [{ key: 'name', sortable: true }, { key: 'age' }] });
    const header = () => find(table, '[data-column-key="name"]');

    expect(header().getAttribute('aria-sort')).toBe('none');
    expect(find(table, '[data-column-key="age"]').hasAttribute('aria-sort')).toBe(false);

    await click(find(header(), '.data-table__sort-button'));

    expect(header().getAttribute('aria-sort')).toBe('ascending');
    expect(queries.at(-1)).toMatchObject({ sort: { key: 'name', direction: 'asc' } });

    await click(find(header(), '.data-table__sort-button'));

    expect(header().getAttribute('aria-sort')).toBe('descending');
    expect(rowKeys(table)[0]).toBe('p30');

    await click(find(header(), '.data-table__sort-button'));

    expect(header().getAttribute('aria-sort')).toBe('ascending');
  });

  it('starts with the default sort', async () => {
    const { source } = peopleSource();
    const { table } = await mountTable({
      source,
      columns: [{ key: 'name', sortable: true }],
      defaultSort: { key: 'name', direction: 'desc' },
    });

    expect(rowKeys(table)[0]).toBe('p30');
  });

  it('takes a header from the column or from the key, a group\'s above its columns', async () => {
    const { table } = await mountTable({
      source: peopleSource().source,
      columns: [{ key: 'name', header: 'Full name' }, { key: 'city' }, {
        header: 'Numbers',
        columns: [{ key: 'age' }],
      }],
    });

    expect(texts(table, '[role="columnheader"]')).toEqual(['Numbers', 'Full name', 'City', 'Age']);
  });

  it('leaves out a hidden column', async () => {
    const { table } = await mountTable({
      source: peopleSource().source,
      columns: [{ key: 'name' }, { key: 'city', hideable: true, hidden: true }],
    });

    expect(texts(table, '[role="columnheader"]')).toEqual(['Name']);
    expect(inside(table).querySelector('.data-table__column-menu, [aria-label="Columns"]')).not.toBeNull();
  });
});

describe('the toolbar', () => {
  it('has no bar for the column menu alone: the menu is at the header row\'s end', async () => {
    const { table } = await mountTable({ source: peopleSource().source, columns: [{ key: 'name' }, { key: 'city' }] });

    expect(inside(table).querySelector('.data-table__bar')).toBeNull();
    expect(find(table, '[data-column-key="city"] .data-table__column-menu').getAttribute('aria-label')).toBe('Columns');
    expect(inside(table).querySelector('[data-column-key="name"] .data-table__column-menu')).toBeNull();
  });

  it('has the column menu in the action column\'s header where the rows have actions', async () => {
    const { table } = await mountTable({
      source: peopleSource().source,
      columns: [{ key: 'name' }],
      actions: [singleRowAction<Person>('edit', () => {}, { label: 'Edit' })],
    });

    expect(inside(table).querySelector('.data-table__bar')).toBeNull();
    expect(find(table, '[role="columnheader"][data-actions] .data-table__column-menu')).not.toBeNull();
  });

  it('keeps the column menu in the bar beside anything else, and in a table of cards', async () => {
    const searchable = await mountTable({ source: peopleSource().source, columns: [{ key: 'name' }] }, {
      searchable: '',
    });

    expect(find(searchable.table, '.data-table__bar .data-table__column-menu')).not.toBeNull();
    expect(inside(searchable.table).querySelector('.data-table__header-menu')).toBeNull();

    const cards = await mountTable({ source: peopleSource().source, columns: [{ key: 'name' }] }, { layout: 'cards' });

    expect(inside(cards.table).querySelector('.data-table__header-menu')).toBeNull();
  });

  it('shows the title, the subtitle and the total', async () => {
    const { table } = await mountTable(
      { source: peopleSource().source, columns: [{ key: 'name' }], title: 'People', subtitle: 'Everyone' },
      { 'show-total': '' },
    );

    expect(find(table, '.data-table__title').textContent).toContain('People');
    expect(find(table, '.data-table__title-total').textContent).toBe('30');
    expect(find(table, '.data-table__subtitle').textContent).toBe('Everyone');
  });

  it('searches on Enter, from page 1, and clears the search with Escape', async () => {
    const { source, queries } = peopleSource();
    const { table } = await mountTable({ source, columns: [{ key: 'name' }] }, { searchable: '', 'page-size': '10' });
    const search = () => find(table, '.data-table__search');

    await click(button(table, 'Next page'));
    await typeInto(search(), 'Person 2');

    expect(queries.at(-1)).toMatchObject({ search: '' });

    search().dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
    await settle();

    expect(queries.at(-1)).toMatchObject({ search: 'Person 2', page: 1 });
    expect(rowKeys(table)).toEqual(allPeople.slice(19, 29).map((person) => person.id));

    search().dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    await settle();

    expect(queries.at(-1)).toMatchObject({ search: '' });
  });

  it('has no search field unless searchable', async () => {
    const { table } = await mountTable({ source: peopleSource().source, columns: [{ key: 'name' }] });

    expect(inside(table).querySelector('.data-table__search')).toBeNull();
  });

  it('reloads by the reload button and by the controller', async () => {
    const { source, queries } = peopleSource();
    const { table, controller } = await mountTable({ source, columns: [{ key: 'name' }] }, { reloadable: '' });

    await click(button(table, 'Reload'));

    expect(queries).toHaveLength(2);

    controller.reload();
    await settle();

    expect(queries).toHaveLength(3);
  });

  it('runs a general action', async () => {
    const add = vi.fn();
    const { table } = await mountTable({
      source: peopleSource().source,
      columns: [{ key: 'name' }],
      actions: [generalAction('new', add, { label: 'New person', variant: 'primary' })],
    });

    await click(button(table, 'New person'));

    expect(add).toHaveBeenCalledOnce();
  });

  it('shows an action in its button variant', async () => {
    const { table } = await mountTable({
      source: peopleSource().source,
      columns: [{ key: 'name' }],
      actions: [generalAction('upload', () => {}, { label: 'Upload', variant: 'subtle' })],
    });

    expect((button(table, 'Upload') as ButtonElement).variant).toBe('subtle');
  });
});

describe('the footer', () => {
  it('changes the page size by the element, from page 1', async () => {
    const { source, queries } = peopleSource();
    const { table } = await mountTable({ source, columns: [{ key: 'name' }] }, { 'page-size': '10' });

    await click(button(table, 'Next page'));
    (table as DataTableElement).pageSize = 5;
    await settle();

    expect(queries.at(-1)).toMatchObject({ page: 1, pageSize: 5 });
    expect(rowKeys(table)).toHaveLength(5);
  });

  it('is hidden with footer="never"', async () => {
    const { table } = await mountTable({ source: peopleSource().source, columns: [{ key: 'name' }] }, {
      footer: 'never',
    });

    expect(inside(table).querySelector('.data-table__footer')).toBeNull();
  });

  it('shows the pager in the toolbar with pager-position="toolbar"', async () => {
    const { table } = await mountTable(
      { source: peopleSource().source, columns: [{ key: 'name' }] },
      { 'pager-position': 'toolbar', 'page-size': '10' },
    );

    const pager = find(table, '.data-table__bar .data-table__pagination');

    expect(pager.getAttribute('appearance')).toBe('minimal');
    expect(pager.shadowRoot?.querySelector('.numbers')).toBeNull();
    expect(inside(table).querySelector('.data-table__footer')).toBeNull();
  });
});

describe('loading', () => {
  it('shows the empty text for no rows', async () => {
    const { table } = await mountTable({
      source: peopleSource([]).source,
      columns: [{ key: 'name' }],
      empty: 'Nobody here',
    });

    expect(find(table, '.data-table__empty').textContent).toContain('Nobody here');
  });

  it('says that the first rows load, once the load takes long, and has the action column already', async () => {
    vi.useFakeTimers();

    try {
      let finish = (): void => {};

      const source = () =>
        new Promise<{ rows: readonly Person[]; total: number }>((resolve) => {
          finish = () => resolve({ rows: allPeople.slice(0, 5), total: 5 });
        });

      const table = document.createElement('test-data-table') as DataTableElement;

      table.controller = createDataTableController<Person>({
        source,
        columns: [{ key: 'name' }],
        actions: [singleRowAction<Person>('open', () => {}, { label: 'Open' })],
      });

      document.body.append(table);
      await vi.advanceTimersByTimeAsync(10);

      const loadingText = () => inside(table).querySelector('.data-table__empty .data-table__empty-text');

      expect(loadingText()?.textContent).toBe('Loading…');
      expect(loadingText()?.hasAttribute('data-waiting')).toBe(true);
      expect(inside(table).querySelector('.data-table__header-cell[data-actions]')).not.toBeNull();

      await vi.advanceTimersByTimeAsync(300);

      expect(loadingText()?.hasAttribute('data-waiting')).toBe(false);

      finish();
      await vi.advanceTimersByTimeAsync(10);

      expect(inside(table).querySelector('.data-table__empty')).toBeNull();
      expect(rowKeys(table)).toHaveLength(5);
    } finally {
      vi.useRealTimers();
    }
  });

  it('shows a failed load in place of the rows, logs the error, and loads again on Try again', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    let fail = true;
    const { source } = peopleSource();

    const { table } = await mountTable<Person>({
      source: (query, signal) =>
        fail ? Promise.reject(new Error('The server is down')) : (source as RowLoader<Person>)(query, signal),
      columns: [{ key: 'name' }],
    }, { 'page-size': '10' });

    expect(find(table, '[role="alert"]').textContent).toBe('The data could not be loaded.');
    expect(table.textContent).not.toContain('The server is down');
    expect(table.textContent).not.toContain('No entries');
    expect(log).toHaveBeenCalledWith(new Error('The server is down'));
    expect(find(table, '.data-table').getAttribute('aria-busy')).not.toBe('true');

    fail = false;
    await click(find(table, '[data-retry]'));

    expect(inside(table).querySelector('[role="alert"]')).toBeNull();
    expect(rowKeys(table)).toHaveLength(10);
    log.mockRestore();
  });

  it('shows no rows of the load before after a failed one, and keeps the page', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    let fail = false;
    const { source } = peopleSource();

    const { table, controller } = await mountTable<Person>({
      source: (query, signal) =>
        fail ? Promise.reject(new Error('The server is down')) : (source as RowLoader<Person>)(query, signal),
      columns: [{ key: 'name' }],
      title: 'People',
    }, { 'show-total': '' });

    await click(button(table, 'Next page'));
    fail = true;
    controller.reload();
    await settle();

    expect(rowKeys(table)).toEqual([]);
    expect(inside(table).querySelector('[role="alert"]')).not.toBeNull();
    expect(inside(table).querySelector('.data-table__title-total')).toBeNull();

    // The page stays: Try again asks for it again, once.
    fail = false;
    await click(find(table, '[data-retry]'));

    expect(rowKeys(table)[0]).toBe('p26');
    log.mockRestore();
  });

  it('ignores the result of an older load', async () => {
    const answers: ((rows: typeof allPeople) => void)[] = [];

    const { table, controller } = await mountTable<(typeof allPeople)[number]>({
      source: () => new Promise((resolve) => answers.push((rows) => resolve({ rows: [...rows], total: rows.length }))),
      columns: [{ key: 'name' }],
    });

    controller.reload();
    await settle();
    answers[1]?.(allPeople.slice(0, 2));
    answers[0]?.(allPeople.slice(5, 9));
    await settle();

    expect(rowKeys(table)).toEqual(['p1', 'p2']);
  });
});

import { describe, expect, it, vi } from 'vitest';

import type { DataTableElement, MenuButtonElement, MenuItem, MenuSection } from '../../../main/index.js';
import { createDataTableController } from '../../../main/index.js';
import { allPeople, button, click, inside, mountTable, peopleSource, rowKeys, settle, texts } from './fixture.js';

describe('rows and paging', () => {
  it('shows the first page of the source, a cell per column', async () => {
    const { source } = peopleSource();
    const { table } = await mountTable({ source, columns: [{ key: 'name' }, { key: 'age', align: 'end' }] }, {
      'page-size': '10',
    });

    expect(rowKeys(table)).toEqual(allPeople.slice(0, 10).map((person) => person.id));
    expect(texts(table, '[role="columnheader"]')).toEqual(['Name', 'Age']);
    expect(texts(table, '[data-row-key="p1"] [role="cell"]')).toEqual(['Person 01', '20']);
    expect(inside(table).querySelector('.data-table__item-range')?.textContent).toBe('1-10 of 30');
  });

  it('goes to another page', async () => {
    const { source, queries } = peopleSource();
    const { table } = await mountTable({ source, columns: [{ key: 'name' }] }, { 'page-size': '10' });

    await click(button(table, 'Next page'));

    expect(rowKeys(table)[0]).toBe('p11');
    expect(queries.at(-1)).toMatchObject({ page: 2, pageSize: 10 });
    expect(inside(table).querySelector('[aria-current="page"]')?.textContent).toBe('2');
  });

  it('gives every pager slot the width of the largest page number', async () => {
    const { source } = peopleSource();
    const { table } = await mountTable({ source, columns: [{ key: 'name' }] }, { 'page-size': '10' });
    const widths = [...inside(table).querySelectorAll('.data-table__page')].map((page) => page.getAttribute('style'));

    // Three pages: one digit.
    expect(widths).toEqual(Array.from({ length: 3 }, () => 'min-width: max(1.7em, calc(1ch + 0.6em));'));
  });

  it('marks the clicked page while it loads, once the load takes long, and keeps the shown page current', async () => {
    vi.useFakeTimers();

    try {
      const pages: (() => void)[] = [];

      const source = (query: { page: number; pageSize: number }) =>
        new Promise<{ rows: typeof allPeople; total: number }>((resolve) => {
          const start = (query.page - 1) * query.pageSize;

          pages.push(() => resolve({ rows: allPeople.slice(start, start + query.pageSize), total: allPeople.length }));
        });

      const table = document.createElement('test-data-table') as DataTableElement;

      table.setAttribute('page-size', '10');
      table.controller = createDataTableController({ source, columns: [{ key: 'name' }] });
      document.body.append(table);
      await vi.advanceTimersByTimeAsync(10);
      pages.shift()?.();
      await vi.advanceTimersByTimeAsync(10);

      const pageButton = (page: string) =>
        [...inside(table).querySelectorAll<HTMLElement>('.data-table__page')].find((item) => item.textContent === page);

      pageButton('3')?.click();
      await vi.advanceTimersByTimeAsync(10);

      expect(pageButton('3')?.hasAttribute('data-pending')).toBe(false);

      await vi.advanceTimersByTimeAsync(300);

      expect(pageButton('3')?.hasAttribute('data-pending')).toBe(true);
      expect(inside(table).querySelector('[aria-current="page"]')?.textContent).toBe('1');

      pages.shift()?.();
      await vi.advanceTimersByTimeAsync(10);

      expect(inside(table).querySelector('[data-pending]')).toBeNull();
      expect(inside(table).querySelector('[aria-current="page"]')?.textContent).toBe('3');
    } finally {
      vi.useRealTimers();
    }
  });

  it('offers the page sizes in the footer as a menu of a quiet button, the current one checked', async () => {
    const { source, queries } = peopleSource();
    const { table } = await mountTable({ source, columns: [{ key: 'name' }] }, { 'page-size': '10' });

    table.pageSizeOptions = [10, 20];
    await settle();

    const button = () => inside(table).querySelector('.data-table__footer .data-table__page-size') as MenuButtonElement;
    const sizes = () => (button().items[0] as MenuSection).items as MenuItem[];

    expect([button().variant, button().placement, button().textContent]).toEqual(['subtle', 'top-end', '10 per page']);
    expect((button().items[0] as MenuSection).label).toBe('Page Size');
    expect(sizes().map((size) => [size.label, size.icon !== undefined])).toEqual([['10', true], ['20', false]]);

    // The current size again: no load.
    sizes()[0]!.onSelect!();
    await settle();
    expect(queries).toHaveLength(1);

    sizes()[1]!.onSelect!();
    await settle();

    expect(button().textContent).toBe('20 per page');

    expect(queries.at(-1)).toMatchObject({ page: 1, pageSize: 20 });
    expect(rowKeys(table)).toHaveLength(20);
  });
});

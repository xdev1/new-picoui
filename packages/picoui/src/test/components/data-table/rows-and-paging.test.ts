import { describe, expect, it, vi } from 'vitest';

import type { DataTableElement, SelectFieldElement } from '../../../main/index.js';
import { createDataTableController } from '../../../main/index.js';
import { button, click, inside, mountTable, PEOPLE, peopleSource, rowKeys, settle, texts } from './fixture.js';

describe('rows and paging', () => {
  it('shows the first page of the source, a cell per column', async () => {
    const { source } = peopleSource();
    const { table } = await mountTable({ source, columns: [{ key: 'name' }, { key: 'age', align: 'end' }] }, {
      'page-size': '10',
    });

    expect(rowKeys(table)).toEqual(PEOPLE.slice(0, 10).map((person) => person.id));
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
    expect(widths).toEqual(Array.from({ length: 3 }, () => 'min-width: max(1.5rem, calc(1ch + 0.5rem));'));
  });

  it('marks the clicked page while it loads, once the load takes long, and keeps the shown page current', async () => {
    vi.useFakeTimers();

    try {
      const pages: (() => void)[] = [];

      const source = (query: { page: number; pageSize: number }) =>
        new Promise<{ rows: typeof PEOPLE; total: number }>((resolve) => {
          const start = (query.page - 1) * query.pageSize;

          pages.push(() => resolve({ rows: PEOPLE.slice(start, start + query.pageSize), total: PEOPLE.length }));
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

  it('offers the page sizes in the footer as a subtle select, the current one chosen', async () => {
    const { source, queries } = peopleSource();
    const { table } = await mountTable({ source, columns: [{ key: 'name' }] }, { 'page-size': '10' });

    table.pageSizeOptions = [10, 20];
    await settle();

    const select = inside(table).querySelector('.data-table__footer .data-table__page-size') as SelectFieldElement;

    expect(select.variant).toBe('subtle');
    expect(select.options.map((option) => option.label)).toEqual(['10 per page', '20 per page']);
    expect(select.value).toBe('10');

    select.value = '20';
    select.dispatchEvent(new Event('change', { bubbles: true }));
    await settle();

    expect(queries.at(-1)).toMatchObject({ page: 1, pageSize: 20 });
    expect(rowKeys(table)).toHaveLength(20);
  });
});

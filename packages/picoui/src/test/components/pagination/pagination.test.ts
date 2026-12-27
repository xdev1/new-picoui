import { afterEach, describe, expect, it, vi } from 'vitest';

import type { MenuButtonElement, MenuItem, MenuSection, PaginationChangeDetail } from '../../../main/index.js';
import { PaginationElement } from '../../../main/index.js';

customElements.define('plain-pagination', class extends PaginationElement {});

afterEach(() => document.body.replaceChildren());

function mount(html: string): PaginationElement {
  document.body.innerHTML = html;

  return document.body.firstElementChild as PaginationElement;
}

const root = (pagination: PaginationElement) => pagination.shadowRoot!;
const pages = (pagination: PaginationElement) =>
  [...root(pagination).querySelectorAll<HTMLElement>('.numbers > *')].map((slot) => slot.textContent);
const page = (pagination: PaginationElement, number: number) =>
  [...root(pagination).querySelectorAll<HTMLElement>('.page')].find((item) => item.textContent === String(number))!;
const arrow = (pagination: PaginationElement, name: string) =>
  root(pagination).querySelector<HTMLElement>(`.arrow[aria-label="${name}"]`)!;
const press = (button: HTMLElement) =>
  (button.shadowRoot?.querySelector('button') ?? button).dispatchEvent(
    new MouseEvent('click', { bubbles: true, composed: true }),
  );
const sizeMenu = (pagination: PaginationElement) => root(pagination).querySelector<MenuButtonElement>('.page-size');
const sizes = (pagination: PaginationElement) => (sizeMenu(pagination)!.items[0] as MenuSection).items as MenuItem[];

describe('PaginationElement', () => {
  it('shows a button per page, the current one marked, with gaps where there are many', () => {
    const pagination = mount('<plain-pagination page="3" page-size="10" total="45"></plain-pagination>');

    expect(pagination.pageCount).toBe(5);
    expect(pages(pagination)).toEqual(['1', '2', '3', '4', '5']);
    expect(root(pagination).querySelector('[aria-current="page"]')?.textContent).toBe('3');
    expect(page(pagination, 4).getAttribute('aria-label')).toBe('Page 4');

    pagination.total = 1000;
    pagination.page = 50;

    expect(pages(pagination)).toEqual(['1', '…', '49', '50', '51', '…', '100']);
  });

  it('has one page without items, and shows a page past the last one as the last', () => {
    const pagination = mount('<plain-pagination></plain-pagination>');

    expect([pagination.page, pagination.pageSize, pagination.total, pagination.pageCount]).toEqual([1, 25, 0, 1]);
    expect(arrow(pagination, 'Previous page').hasAttribute('disabled')).toBe(true);
    expect(arrow(pagination, 'Next page').hasAttribute('disabled')).toBe(true);

    pagination.total = 30;
    pagination.page = 9;

    expect(root(pagination).querySelector('[aria-current="page"]')?.textContent).toBe('2');
  });

  it('goes to the page the user chose, and says so', () => {
    const pagination = mount('<plain-pagination page="2" page-size="10" total="45"></plain-pagination>');
    const changes: PaginationChangeDetail[] = [];

    pagination.addEventListener('change', (event) => changes.push(event.detail));

    press(page(pagination, 4));
    expect([pagination.page, pagination.getAttribute('page')]).toEqual([4, '4']);

    press(arrow(pagination, 'Next page'));
    press(arrow(pagination, 'Previous page'));
    // The current page again: no change.
    press(page(pagination, 4));

    expect(changes).toEqual([{ page: 4, pageSize: 10 }, { page: 5, pageSize: 10 }, { page: 4, pageSize: 10 }]);
  });

  it('leaves a canceled choice to the app, and marks it while it loads', () => {
    const pagination = mount('<plain-pagination page="1" page-size="10" total="45"></plain-pagination>');

    pagination.addEventListener('change', (event) => event.preventDefault());
    press(page(pagination, 3));

    expect(pagination.page).toBe(1);
    expect(root(pagination).querySelector('[data-pending]')).toBeNull();

    pagination.loading = true;

    expect(root(pagination).querySelector('[data-pending]')?.textContent).toBe('3');
    expect(root(pagination).querySelector('[aria-current="page"]')?.textContent).toBe('1');

    pagination.page = 3;
    pagination.loading = false;

    expect(root(pagination).querySelector('[data-pending]')).toBeNull();
    expect(root(pagination).querySelector('[aria-current="page"]')?.textContent).toBe('3');
  });

  it('shows the range of the items only when asked for', () => {
    const pagination = mount('<plain-pagination page="2" page-size="10" total="45"></plain-pagination>');

    expect(root(pagination).querySelector('[part="range"]')).toBeNull();

    pagination.showRange = true;
    expect(root(pagination).querySelector('[part="range"]')?.textContent).toBe('11-20 of 45');

    pagination.page = 5;
    pagination.total = 41;
    expect(root(pagination).querySelector('[part="range"]')?.textContent).toBe('41 of 41');
  });

  it('offers the page sizes in a menu, and keeps the first item shown on the page of the new size', () => {
    const pagination = mount('<plain-pagination page="3" page-size="10" total="95"></plain-pagination>');
    const change = vi.fn((event: CustomEvent<PaginationChangeDetail>) => event.detail);

    expect(sizeMenu(pagination)).toBeNull();

    pagination.pageSizeOptions = [10, 25, 50];
    pagination.addEventListener('change', change);

    expect([sizeMenu(pagination)!.textContent, sizeMenu(pagination)!.placement]).toEqual(['10 per page', 'top-end']);
    expect(sizes(pagination).map((size) => [size.label, size.icon !== undefined])).toEqual([
      ['10', true],
      ['25', false],
      ['50', false],
    ]);

    // The current size again: no change.
    sizes(pagination)[0]!.onSelect!();
    expect(change).not.toHaveBeenCalled();

    // Item 21 was the first one shown: on page 1 of 25 a page.
    sizes(pagination)[1]!.onSelect!();

    expect(change.mock.results[0]!.value).toEqual({ page: 1, pageSize: 25 });
    expect([pagination.page, pagination.pageSize, pagination.pageCount]).toEqual([1, 25, 4]);
    expect(sizeMenu(pagination)!.textContent).toBe('25 per page');
  });

  it('shows "3 of 6" in the numbers\' place when compact, and only the arrows when minimal', () => {
    const pagination = mount(
      '<plain-pagination appearance="compact" page="3" page-size="10" total="55"></plain-pagination>',
    );

    expect(root(pagination).querySelector('.numbers')).toBeNull();
    expect(root(pagination).querySelector('.compact')?.textContent).toBe('3 of 6');

    pagination.appearance = 'minimal';
    pagination.showRange = true;

    expect(root(pagination).querySelector('.compact')).toBeNull();
    expect(root(pagination).querySelector('[part="range"]')?.textContent).toBe('21-30 of 55');

    // With several page sizes, the range is the button of their menu, which opens below.
    pagination.pageSizeOptions = [10, 20];

    expect(root(pagination).querySelector('[part="range"]')).toBeNull();
    expect([sizeMenu(pagination)!.textContent, sizeMenu(pagination)!.placement]).toEqual(['21-30 of 55', 'bottom-end']);
  });

  it('is a navigation named by its label', () => {
    const pagination = mount('<plain-pagination total="40"></plain-pagination>');
    const nav = () => root(pagination).querySelector('nav')!;

    expect(nav().getAttribute('aria-label')).toBe('Pagination');

    pagination.label = 'Pages of the orders';
    expect(nav().getAttribute('aria-label')).toBe('Pages of the orders');
  });

  it('takes an invalid attribute as the default, and refuses an invalid property', () => {
    const pagination = mount(
      '<plain-pagination page="0" page-size="x" total="-3" appearance="large"></plain-pagination>',
    );

    expect([pagination.page, pagination.pageSize, pagination.total, pagination.appearance]).toEqual([
      1,
      25,
      0,
      'numbers',
    ]);
    expect(() => (pagination.page = 1.5)).toThrow(RangeError);
    expect(() => (pagination.pageSize = 0)).toThrow(RangeError);
    expect(() => (pagination.pageSizeOptions = [10, 0])).toThrow(RangeError);
  });
});

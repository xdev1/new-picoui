import { afterEach, describe, expect, it } from 'vitest';

import { PaginationElement } from '../../../main/index.js';

if (customElements.get('plain-pagination') === undefined) {
  customElements.define('plain-pagination', class extends PaginationElement {});
}

afterEach(() => document.body.replaceChildren());

function mount(width: string, attributes = ''): PaginationElement {
  document.body.innerHTML =
    `<div style="width: ${width}"><plain-pagination page="3" page-size="10" total="250" ${attributes}></plain-pagination></div>`;

  const pagination = document.querySelector<PaginationElement>('plain-pagination')!;

  pagination.pageSizeOptions = [10, 25];
  // Rendered before it is measured: reading the shadow root runs the pending render.
  void pagination.shadowRoot;

  return pagination;
}

const shown = (pagination: PaginationElement, selector: string) =>
  pagination.shadowRoot!.querySelector<HTMLElement>(selector)?.checkVisibility() ?? false;

describe('PaginationElement in the browser', () => {
  it('shows the page numbers where they fit, and "3 of 25" in their place where it is narrow', () => {
    const wide = mount('600px', 'show-range');

    expect([shown(wide, '.numbers'), shown(wide, '.compact')]).toEqual([true, false]);

    const narrow = mount('300px', 'show-range');

    expect([shown(narrow, '.numbers'), shown(narrow, '.compact')]).toEqual([false, true]);
    expect(narrow.shadowRoot!.querySelector('.compact')!.textContent).toBe('3 of 25');
  });

  it('has the range at its start and the pages with the page size at its end, in one line', () => {
    const pagination = mount('600px', 'show-range');
    const rect = (selector: string) => pagination.shadowRoot!.querySelector(selector)!.getBoundingClientRect();
    const host = pagination.getBoundingClientRect();

    expect(host.width).toBe(600);
    expect(Math.round(rect('.range').left)).toBe(Math.round(host.left));
    expect(Math.round(rect('.side').right)).toBe(Math.round(host.right));
    expect(rect('.range').bottom).toBeLessThanOrEqual(rect('.side').bottom);
    expect(host.height).toBeLessThan(40);
  });

  it('is only as wide as its arrows when minimal', async () => {
    const pagination = mount('600px', 'appearance="minimal"');

    // Its buttons are elements too, which render after it.
    await new Promise((resolve) => setTimeout(resolve));

    expect(pagination.getBoundingClientRect().width).toBeLessThan(80);
    expect(pagination.getBoundingClientRect().width).toBeGreaterThan(40);
  });

  it('keeps the pages\' width while paging', () => {
    const pagination = mount('600px');
    const width = () => pagination.shadowRoot!.querySelector('.pager')!.getBoundingClientRect().width;
    const first = width();

    pagination.page = 12;
    expect(width()).toBe(first);

    pagination.page = 25;
    expect(width()).toBe(first);
  });
});

import { describe, expect, it } from 'vitest';

import { BreadcrumbElement } from '../../../main/index.js';

customElements.define('browser-breadcrumb', class extends BreadcrumbElement {});

function mount(width: string, compact: boolean): BreadcrumbElement {
  const breadcrumb = document.createElement('browser-breadcrumb') as BreadcrumbElement;

  breadcrumb.style.width = width;
  breadcrumb.compact = compact;

  breadcrumb.items = [
    { label: 'Boards', href: '#/boards' },
    { label: 'Supervisory Board', href: '#/boards/7' },
    { label: 'Meeting of December 14' },
  ];

  document.body.replaceChildren(breadcrumb);

  // Reading the shadow root runs the pending render.
  expect(breadcrumb.shadowRoot).not.toBeNull();

  return breadcrumb;
}

const shown = (breadcrumb: BreadcrumbElement) =>
  [...breadcrumb.shadowRoot!.querySelectorAll<HTMLElement>('.crumb')].filter((crumb) => crumb.checkVisibility());

describe('BreadcrumbElement in the browser', () => {
  it('is one line, also where it does not fit: its entries are cut', () => {
    const wide = mount('600px', false);
    const height = wide.getBoundingClientRect().height;

    expect(shown(wide)).toHaveLength(3);

    const narrow = mount('160px', false);
    const list = narrow.shadowRoot!.querySelector('ol')!;

    expect(narrow.getBoundingClientRect().height).toBe(height);
    expect(list.scrollWidth).toBeLessThanOrEqual(list.clientWidth + 1);
  });

  it('compact: only the entry before the current one, as a step back, and the current page', () => {
    const breadcrumb = mount('300px', true);
    const crumbs = shown(breadcrumb);

    expect(crumbs.map((crumb) => crumb.textContent)).toEqual(['Supervisory Board', 'Meeting of December 14']);

    // The step back takes at most 40% of the line.
    const back = crumbs[0]!.closest('li')!.getBoundingClientRect().width;

    expect(back).toBeLessThanOrEqual(0.4 * 300 + 1);
  });
});

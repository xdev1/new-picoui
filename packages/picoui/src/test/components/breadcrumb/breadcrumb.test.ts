import { afterEach, describe, expect, it, vi } from 'vitest';

import type { AppRootElement as AppRootType, BreadcrumbNavigateDetail } from '../../../main/index.js';
import { AppRootElement, BreadcrumbElement, BreadcrumbItemElement } from '../../../main/index.js';

customElements.define('plain-breadcrumb', class extends BreadcrumbElement {});
customElements.define('plain-breadcrumb-item', class extends BreadcrumbItemElement {});
customElements.define('plain-breadcrumb-provider', class extends AppRootElement {});

afterEach(() => {
  document.body.replaceChildren();
});

function mount(html: string): BreadcrumbElement {
  document.body.innerHTML = html;

  return document.body.querySelector<BreadcrumbElement>('plain-breadcrumb')!;
}

const crumbsOf = (breadcrumb: BreadcrumbElement) => [...breadcrumb.shadowRoot!.querySelectorAll<HTMLElement>('.crumb')];

const shapeOf = (breadcrumb: BreadcrumbElement) =>
  crumbsOf(breadcrumb).map((crumb) => [crumb.localName, crumb.textContent]);

describe('BreadcrumbElement', () => {
  it('shows its items: a button each, text without an href, the last one the current page', () => {
    const breadcrumb = mount('<plain-breadcrumb></plain-breadcrumb>');

    breadcrumb.items = [
      { label: 'Boards', href: '/boards' },
      { label: '2026' },
      { label: 'Supervisory Board', href: '/boards/7' },
    ];

    expect(shapeOf(breadcrumb)).toEqual([['button', 'Boards'], ['span', '2026'], ['span', 'Supervisory Board']]);
    expect(crumbsOf(breadcrumb).map((crumb) => crumb.getAttribute('aria-current'))).toEqual([null, null, 'page']);
    expect(breadcrumb.shadowRoot!.querySelector('nav ol')!.children).toHaveLength(3);
    expect(breadcrumb.shadowRoot!.querySelector('slot[name="item-2"]')).not.toBeNull();
  });

  it('shows an entry\'s icon before its label', () => {
    const breadcrumb = mount('<plain-breadcrumb></plain-breadcrumb>');

    breadcrumb.items = [{ label: 'Home', href: '/', icon: 'url("home.svg")' }, { label: 'Boards' }];

    const [home, boards] = crumbsOf(breadcrumb);

    expect(home!.firstElementChild!.classList.contains('icon')).toBe(true);
    expect(home!.lastElementChild!.classList.contains('label')).toBe(true);
    expect(home!.textContent).toBe('Home');
    expect(boards!.querySelector('.icon')).toBeNull();
  });

  it('reads its item elements while `items` is empty, and follows their changes', () => {
    const breadcrumb = mount(`
      <plain-breadcrumb>
        <plain-breadcrumb-item href="/boards"> Boards </plain-breadcrumb-item>
        <plain-breadcrumb-item>Supervisory Board</plain-breadcrumb-item>
      </plain-breadcrumb>
    `);
    const [first, second] = [...breadcrumb.children] as BreadcrumbItemElement[];

    expect(shapeOf(breadcrumb)).toEqual([['button', 'Boards'], ['span', 'Supervisory Board']]);
    expect([first!.hidden, first!.label, first!.href]).toEqual([true, 'Boards', '/boards']);

    second!.textContent = 'Audit Committee';
    second!.href = '/boards/8';

    const third = document.createElement('plain-breadcrumb-item');

    third.textContent = 'Meeting';
    breadcrumb.append(third);

    return Promise.resolve().then(() => {
      expect(shapeOf(breadcrumb)).toEqual([['button', 'Boards'], ['button', 'Audit Committee'], ['span', 'Meeting']]);

      first!.remove();
      expect(shapeOf(breadcrumb)).toEqual([['button', 'Audit Committee'], ['span', 'Meeting']]);

      // The property wins while it has entries.
      breadcrumb.items = [{ label: 'Files' }];
      expect(shapeOf(breadcrumb)).toEqual([['span', 'Files']]);

      breadcrumb.items = [];
      expect(shapeOf(breadcrumb)).toEqual([['button', 'Audit Committee'], ['span', 'Meeting']]);
    });
  });

  it('fires a cancelable navigate for a click, and opens the page nobody canceled', () => {
    const breadcrumb = mount('<plain-breadcrumb></plain-breadcrumb>');
    const assign = vi.fn();
    const details: BreadcrumbNavigateDetail[] = [];

    vi.stubGlobal('location', { assign });
    breadcrumb.items = [{ label: 'Boards', href: '#/boards' }, { label: 'Supervisory Board' }];
    breadcrumb.addEventListener('navigate', (event) => details.push(event.detail));

    crumbsOf(breadcrumb)[0]!.click();

    expect(details).toEqual([{ href: '#/boards' }]);
    expect(assign).toHaveBeenCalledWith('#/boards');

    breadcrumb.addEventListener('navigate', (event) => event.preventDefault());
    crumbsOf(breadcrumb)[0]!.click();

    expect(details).toHaveLength(2);
    expect(assign).toHaveBeenCalledTimes(1);

    vi.unstubAllGlobals();
  });

  it('is named "Breadcrumb", in the provider\'s language, or by its label', () => {
    const provider = document.createElement('plain-breadcrumb-provider') as AppRootType;
    const breadcrumb = document.createElement('plain-breadcrumb') as BreadcrumbElement;
    const nameOf = () => breadcrumb.shadowRoot!.querySelector('nav')!.getAttribute('aria-label');

    document.body.append(breadcrumb);
    expect(nameOf()).toBe('Breadcrumb');

    provider.i18n = {
      currentLocale: () => 'de-DE',
      translate: (_namespace, key) => (key === 'breadcrumbLabel' ? 'Brotkrumen' : null),
    };
    provider.append(breadcrumb);
    document.body.append(provider);
    expect(nameOf()).toBe('Brotkrumen');

    breadcrumb.label = 'Folder';
    expect(nameOf()).toBe('Folder');
    expect(breadcrumb.getAttribute('label')).toBe('Folder');
  });

  it('reflects `compact`', () => {
    const breadcrumb = mount('<plain-breadcrumb compact></plain-breadcrumb>');

    expect(breadcrumb.compact).toBe(true);

    breadcrumb.compact = false;
    expect(breadcrumb.hasAttribute('compact')).toBe(false);
  });
});

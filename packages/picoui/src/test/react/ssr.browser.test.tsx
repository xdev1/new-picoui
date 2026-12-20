import { act } from 'react';
import type { Root } from 'react-dom/client';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { BreadcrumbItem } from '../../main/index.js';
import { BreadcrumbElement, CardElement } from '../../main/index.js';
import { Breadcrumb } from '../../main/react/index.js';
import breadcrumbHtml from './ssr/breadcrumb.html?raw';
import breadcrumbItemsHtml from './ssr/breadcrumb-items.html?raw';
import serverHtml from './ssr/card.html?raw';
import { BreadcrumbFixture, BreadcrumbItemsFixture, CardFixture } from './ssr/fixtures.js';

// A server's markup of a component (`ssr/card.html`, written by `ssr.server.test.tsx`) in the browser: shown before
// any script, then taken over by React and by the element.

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root | null = null;

afterEach(() => {
  act(() => root?.unmount());
  root = null;
  document.body.replaceChildren();
});

// The server's markup as the browser's parser reads a page: with its declarative shadow roots.
function serve(html = serverHtml): HTMLElement {
  const container = document.createElement('div');

  document.body.append(container);
  container.setHTMLUnsafe(html);

  return container;
}

describe('a server\'s markup of Card', () => {
  it('shows the card before any script: a shadow root with its styles', () => {
    const host = serve().firstElementChild!;
    const shadow = host.shadowRoot!;

    expect(host instanceof CardElement).toBe(false);
    expect(host.querySelector('template')).toBeNull();
    expect(getComputedStyle(host).display).toBe('block');
    expect(getComputedStyle(shadow.querySelector('.card')!).borderTopWidth).toBe('1px');
    expect(shadow.querySelector('.heading')!.textContent).toBe('Next meetings');
    expect(shadow.querySelector<HTMLElement>('.footer')!.hidden).toBe(false);
    expect(shadow.querySelector<HTMLSlotElement>('slot:not([name])')!.assignedElements()[0]!.id).toBe('content');
  });

  it('is taken over by React and the element: no mismatch, the same nodes', async () => {
    const container = serve();
    const host = container.firstElementChild as CardElement;
    const shadow = host.shadowRoot!;
    const card = shadow.querySelector('.card')!;
    const heading = shadow.querySelector('.heading')!;
    const content = host.querySelector('#content')!;
    const errors: unknown[] = [];
    const logged = vi.spyOn(console, 'error');

    await act(async () => {
      root = hydrateRoot(container, <CardFixture />, { onRecoverableError: (error) => errors.push(error) });
    });

    expect(errors).toEqual([]);
    expect(logged).not.toHaveBeenCalled();
    logged.mockRestore();

    // React's: the element and its content are the server's.
    expect(container.firstElementChild).toBe(host);
    expect(host.querySelector('#content')).toBe(content);
    expect(host).toBeInstanceOf(CardElement);
    expect(host.heading).toBe('Next meetings');

    // The element's: the server's shadow root and its elements, the stylesheet in place of the server's styles.
    expect(host.shadowRoot).toBe(shadow);
    expect(shadow.querySelector('.card')).toBe(card);
    expect(shadow.querySelector('.heading')).toBe(heading);
    expect(shadow.querySelector('style')).toBeNull();
    expect(shadow.adoptedStyleSheets).toHaveLength(1);
    expect(getComputedStyle(card).borderTopWidth).toBe('1px');
    expect(shadow.querySelector<HTMLElement>('.footer')!.hidden).toBe(false);
  });

  it('lives on as any card: its props and its slots change it', async () => {
    const container = serve();
    const host = container.firstElementChild as CardElement;

    await act(async () => {
      root = hydrateRoot(container, <CardFixture />);
    });

    const shadow = host.shadowRoot!;
    const heading = shadow.querySelector('.heading')!;

    await act(async () => {
      root!.render(<CardFixture heading="Past meetings" />);
    });

    expect(shadow.querySelector('.heading')).toBe(heading);
    expect(heading.textContent).toBe('Past meetings');
    expect(host.getAttribute('heading')).toBe('Past meetings');

    // The slots of the server's markup tell their changes too.
    host.querySelector('[slot="footer"]')!.remove();
    await new Promise((resolve) => setTimeout(resolve));

    expect(shadow.querySelector<HTMLElement>('.footer')!.hidden).toBe(true);
  });
});

describe('a server\'s markup of Breadcrumb', () => {
  const crumbsOf = (host: Element) => [...host.shadowRoot!.querySelectorAll('.crumb')];

  it('shows the entries before any script', () => {
    const host = serve(breadcrumbHtml).firstElementChild!;

    expect(host instanceof BreadcrumbElement).toBe(false);
    expect(crumbsOf(host).map((crumb) => crumb.localName)).toEqual(['button', 'button', 'span']);
    expect(host.querySelector('#board')!.textContent).toBe('Supervisory Board');
    expect(host.shadowRoot!.querySelector<HTMLSlotElement>('slot[name="item-2"]')!.assignedElements()).toHaveLength(1);
  });

  it('is taken over with its entries: no mismatch, the same nodes, the buttons work', async () => {
    const container = serve(breadcrumbHtml);
    const host = container.firstElementChild as BreadcrumbElement;
    const crumbs = crumbsOf(host);
    const board = host.querySelector('#board')!;
    const onNavigate = vi.fn();
    const errors: unknown[] = [];
    const logged = vi.spyOn(console, 'error');

    await act(async () => {
      root = hydrateRoot(container, <BreadcrumbFixture onNavigate={onNavigate} />, {
        onRecoverableError: (error) => errors.push(error),
      });
    });

    expect(errors).toEqual([]);
    expect(logged).not.toHaveBeenCalled();
    logged.mockRestore();

    expect(container.firstElementChild).toBe(host);
    expect(host).toBeInstanceOf(BreadcrumbElement);
    expect(host.hasAttribute('defer-hydration')).toBe(false);
    expect(host.items.map((item) => item.label)).toEqual(['Home', 'Boards', '']);
    expect(crumbsOf(host)).toEqual(crumbs);
    expect(host.querySelector('#board')).toBe(board);

    (crumbs[1] as HTMLButtonElement).click();
    expect(onNavigate).toHaveBeenCalledWith('/boards');

    await act(async () => {
      root!.render(<BreadcrumbFixture board="Advisory Board" onNavigate={onNavigate} />);
    });

    expect(host.querySelector('#board')).toBe(board);
    expect(board.textContent).toBe('Advisory Board');
  });

  it('is taken over with its item components: no mismatch, the same nodes, and it follows them', async () => {
    const container = serve(breadcrumbItemsHtml);
    const host = container.firstElementChild as BreadcrumbElement;
    const crumbs = crumbsOf(host);
    const items = [...host.children];
    const errors: unknown[] = [];
    const logged = vi.spyOn(console, 'error');

    expect(crumbs.map((crumb) => crumb.textContent)).toEqual(['Boards', 'Supervisory Board']);
    expect(items.map((item) => (item as HTMLElement).hidden)).toEqual([true, true]);

    await act(async () => {
      root = hydrateRoot(container, <BreadcrumbItemsFixture />, {
        onRecoverableError: (error) => errors.push(error),
      });
    });

    expect(errors).toEqual([]);
    expect(logged).not.toHaveBeenCalled();
    logged.mockRestore();

    expect(container.firstElementChild).toBe(host);
    expect([...host.children]).toEqual(items);
    expect(host.hasAttribute('defer-hydration')).toBe(false);
    expect(crumbsOf(host)).toEqual(crumbs);

    await act(async () => {
      root!.render(<BreadcrumbItemsFixture board="Advisory Board" />);
    });

    expect(crumbsOf(host).map((crumb) => crumb.textContent)).toEqual(['Boards', 'Advisory Board']);
  });

  it('keeps the server\'s markup while its properties are still to come', async () => {
    // The component's element class under its tag, as after a first render.
    const first = document.createElement('div');
    const firstRoot = createRoot(first);

    document.body.append(first);
    await act(async () => firstRoot.render(<Breadcrumb items={[]} />));
    await act(async () => firstRoot.unmount());

    // Parsed with the class there: the element is one at once, with no entries of its own yet.
    const host = serve(breadcrumbHtml).firstElementChild as BreadcrumbElement;
    const crumbs = crumbsOf(host);

    expect(host).toBeInstanceOf(BreadcrumbElement);
    expect(host.items).toEqual([]);

    await new Promise((resolve) => setTimeout(resolve));

    expect(crumbsOf(host)).toEqual(crumbs);
    expect(crumbs).toHaveLength(3);

    // What the component does once it has set the properties.
    const items: BreadcrumbItem[] = [{ label: 'Home', href: '/' }, { label: 'Boards', href: '/boards' }, { label: '' }];

    host.items = items;
    host.removeAttribute('defer-hydration');

    expect(crumbsOf(host)).toEqual(crumbs);
    expect(host.shadowRoot!.querySelector('style')).toBeNull();
  });
});

import { createContext, useContext, useState } from 'react';
import type { Root } from 'react-dom/client';
import { createRoot } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';

import type { LoginElement, MenuButtonElement, NavTreeElement } from '../../main/index.js';
import type { NavTreeItem } from '../../main/react/index.js';
import { AppRoot, Cockpit, Login, MenuButton, NavTree, TreeView } from '../../main/react/index.js';
import { deepAll } from '../deep-all.js';

const Company = createContext('none');

let root: Root | null = null;
let unmounted = 0;

afterEach(() => {
  root?.unmount();
  root = null;
  unmounted = 0;
  document.body.replaceChildren();
});

function mount(content: React.ReactNode): HTMLElement {
  const host = document.createElement('div');

  document.body.append(host);
  root ??= createRoot(host);
  root.render(content);

  return host;
}

function Star({ name = 'star' }: { name?: string }) {
  const company = useContext(Company);
  const [id] = useState(() => crypto.randomUUID());

  return (
    <svg
      className="star"
      data-name={name}
      data-company={company}
      data-id={id}
      viewBox="0 0 24 24"
      ref={() => () => {
        unmounted++;
      }}
    >
      <circle cx="12" cy="12" r="9" fill="currentColor" />
    </svg>
  );
}

const itemsOf = (name: string): NavTreeItem[] => [
  { id: 'a', label: 'A', href: '#a', icon: <Star name={name} /> },
  { id: 'b', label: 'B', href: '#b', icon: 'url("b.svg")' },
];

const placesOf = (selector: string) => deepAll(selector).filter((each) => each.localName.startsWith('internal-place'));
const stars = () => deepAll<SVGElement>('.star');

describe('an icon of React', () => {
  it('is rendered in the tree of its component, at the size of its place and in its color', async () => {
    mount(
      <AppRoot>
        <Company value="Acme">
          <NavTree items={itemsOf('one')} active="a" />
        </Company>
      </AppRoot>,
    );

    await vi.waitFor(() => expect(stars()).toHaveLength(1));

    const [star] = stars();
    const place = placesOf('.icon')[0]!;

    expect(star!.dataset['company']).toBe('Acme');
    expect(star!.getBoundingClientRect().width).toBeCloseTo(16.8, 0);
    expect(star!.getBoundingClientRect().height).toBeCloseTo(16.8, 0);
    expect(getComputedStyle(place).backgroundColor).toBe('rgba(0, 0, 0, 0)');
    expect(getComputedStyle(place).maskImage).toBe('none');
    expect(place.getAttribute('aria-hidden')).toBe('true');
  });

  it('is updated in place, and unmounted with its element', async () => {
    const host = mount(
      <AppRoot>
        <NavTree items={itemsOf('one')} />
      </AppRoot>,
    );

    await vi.waitFor(() => expect(stars()).toHaveLength(1));

    const id = stars()[0]!.dataset['id'];

    root!.render(
      <AppRoot>
        <NavTree items={itemsOf('two')} />
      </AppRoot>,
    );
    await vi.waitFor(() => expect(stars()[0]!.dataset['name']).toBe('two'));

    expect(stars()[0]!.dataset['id']).toBe(id);

    unmounted = 0;
    root!.render(
      <AppRoot>
        <NavTree items={[{ id: 'a', label: 'A', href: '#a', icon: 'url("a.svg")' }]} />
      </AppRoot>,
    );
    await vi.waitFor(() => expect(unmounted).toBe(1));

    const tree = [...host.querySelectorAll<HTMLElement>('*')].find((each): each is NavTreeElement =>
      each.localName.startsWith('internal-nav-tree')
    )!;

    expect(tree.shadowRoot!.querySelector<HTMLElement>('.icon')!.style.maskImage).toContain('a.svg');
  });

  it('may be at several places at once', async () => {
    // Wide enough for the sidebar and the taskbar.
    await page.viewport(1200, 800);

    mount(
      <AppRoot>
        <div style={{ height: '30rem' }}>
          <Cockpit headline="App" items={itemsOf('one')} nav="side" open={['a']} active="a" />
        </div>
      </AppRoot>,
    );

    await vi.waitFor(() => expect(stars().length).toBeGreaterThanOrEqual(2));
  });

  it('is rendered without an AppRoot too', async () => {
    mount(<TreeView nodes={[{ id: 'a', label: 'A', icon: <Star /> }]} />);

    await vi.waitFor(() => expect(stars()).toHaveLength(1));
  });

  it('may be the headline\'s icon of the nav tree', async () => {
    mount(
      <AppRoot>
        <NavTree items={[]} headline="Boards" headlineIcon={<Star />} />
      </AppRoot>,
    );

    await vi.waitFor(() => expect(stars()).toHaveLength(1));
  });

  it('stays while its menu is rendered again', async () => {
    let button: MenuButtonElement | null = null;

    mount(
      <AppRoot>
        <MenuButton
          ref={(element) => {
            button = element;
          }}
          items={[{ label: 'One', icon: <Star /> }, { label: 'Two' }]}
        >
          Menu
        </MenuButton>
      </AppRoot>,
    );

    await vi.waitFor(() => expect(button).not.toBeNull());
    button!.shadowRoot!.querySelector<HTMLElement>('[aria-haspopup="menu"]')!.click();
    await vi.waitFor(() => expect(stars()).toHaveLength(1));

    const id = stars()[0]!.dataset['id'];

    unmounted = 0;
    deepAll('[role="menuitem"]')[1]!.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, composed: true }));
    await new Promise((resolve) => setTimeout(resolve, 50));

    expect(deepAll('[role="menuitem"]')[1]!.hasAttribute('data-active')).toBe(true);
    expect(stars()[0]!.dataset['id']).toBe(id);
    expect(unmounted).toBe(0);
  });

  it('may be a login provider\'s', async () => {
    let login: LoginElement | null = null;

    mount(
      <AppRoot>
        <Login
          ref={(element) => {
            login = element;
          }}
          providers={[{ id: 'acme', label: 'Acme', icon: <Star /> }]}
          signInWith={async () => {}}
        />
      </AppRoot>,
    );

    await vi.waitFor(() => expect(stars()).toHaveLength(1));
    expect(login).not.toBeNull();
  });
});

import type { ReactNode } from 'react';
import { createContext, useContext, useEffect } from 'react';
import type { Root } from 'react-dom/client';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';

import type { MenuEntry } from '../../main/react/index.js';
import { AppRoot, Cockpit, ContextMenu, MenuButton } from '../../main/react/index.js';
import { deepAll } from '../deep-all.js';

const Company = createContext('none');
const onGone = vi.fn();

let root: Root;
let host: HTMLElement;

beforeEach(async () => {
  await page.viewport(1200, 800);
  onGone.mockClear();
  host = document.createElement('div');

  const style = document.createElement('style');

  style.textContent = '.mail { color: rgb(200, 0, 100); } .small { width: 8px; height: 8px; }';
  document.body.append(style, host);
  root = createRoot(host);
});

afterEach(() => {
  root.unmount();
  document.body.replaceChildren();
});

function Mail({ name }: { name: string }) {
  const company = useContext(Company);

  useEffect(() => onGone, []);

  return (
    <span className="line" data-company={company}>
      {name} <b className="mail">mail</b>
    </span>
  );
}

const isShown = (element: Element) => element.checkVisibility() && element.getBoundingClientRect().width > 0;
const shown = (selector: string) => deepAll(selector).filter(isShown);
const line = () => shown('.line')[0]!;
const item = (label: string) => shown('[role="menuitem"]').find((each) => each.ariaLabel === label)!;

const render = (content: ReactNode) =>
  root.render(
    <AppRoot>
      <Company value="Acme">
        <div style={{ height: '30rem' }}>{content}</div>
      </Company>
    </AppRoot>,
  );

const open = (prefix: string) =>
  vi.waitFor(() => {
    const button = deepAll(`[aria-haspopup="menu"]`).find((each) =>
      (each.getRootNode() as ShadowRoot).host.localName.startsWith(prefix)
      && each.getAttribute('aria-expanded') !== 'true'
    );

    expect(button).toBeDefined();
    button!.click();
  });

const ada = (onSelect?: () => void): MenuEntry => ({
  label: 'Ada',
  description: 'ada@example.com',
  content: <Mail name="Ada" />,
  ...(onSelect === undefined ? {} : { onSelect }),
});

describe('the content of a menu item in React', () => {
  it('is in the app\'s DOM, with its CSS and everything around the component, once the menu is open', async () => {
    const onSelect = vi.fn();

    render(<MenuButton items={[ada(onSelect)]}>Menu</MenuButton>);
    await vi.waitFor(() => expect(deepAll('[role="menuitem"]')).toHaveLength(1));
    expect(deepAll('.line')).toHaveLength(0);

    await open('internal-menu-button');
    await vi.waitFor(() => expect(shown('.line')).toHaveLength(1));

    expect(line().dataset['company']).toBe('Acme');
    expect(line().getRootNode()).toBe(document);
    expect(getComputedStyle(line().querySelector('.mail')!).color).toBe('rgb(200, 0, 100)');
    expect(item('Ada').ariaDescription).toBe('ada@example.com');
    expect(shown('.menu-popup__label')).toHaveLength(0);

    line().click();
    expect(onSelect).toHaveBeenCalledOnce();
  });

  it('stays while the items, the highlight and the button\'s text change', async () => {
    render(<MenuButton items={[ada(), { label: 'Two' }]}>Menu</MenuButton>);
    await open('internal-menu-button');
    await vi.waitFor(() => expect(shown('.line')).toHaveLength(1));

    const before = line();

    shown('[role="menuitem"]')[1]!.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, composed: true }));
    render(<MenuButton items={[ada(), { label: 'Two' }, { label: 'Three' }]}>Another text</MenuButton>);
    await vi.waitFor(() => expect(shown('[role="menuitem"]')).toHaveLength(3));
    await new Promise((resolve) => setTimeout(resolve, 50));

    expect(line()).toBe(before);
    expect(onGone).not.toHaveBeenCalled();
    expect(host.textContent).toContain('Another text');
  });

  it('is passed on through the nav tree and the cockpit, and gone with its item', async () => {
    const items = (menu: MenuEntry[]) => [{ id: 'home', label: 'Home', href: '#home', menu }];

    render(<Cockpit nav="side" headline="App" items={items([ada()])} />);
    await open('internal-nav-tree-menu-button');
    await vi.waitFor(() => expect(shown('.line')).toHaveLength(1));

    expect(line().dataset['company']).toBe('Acme');
    expect(line().getRootNode()).toBe(document);

    const cockpit = line().parentElement!.parentElement!;

    expect(cockpit.localName).toMatch(/^internal-cockpit-\d+$/);

    render(<Cockpit nav="side" headline="App" items={items([{ label: 'Ben' }])} />);
    await vi.waitFor(() => expect(onGone).toHaveBeenCalled());

    expect(deepAll('.line')).toHaveLength(0);
    expect(deepAll('[slot^="content-"]')).toHaveLength(0);
  });

  it('works in a submenu and in a context menu', async () => {
    render(
      <>
        <MenuButton items={[{ label: 'People', submenu: [ada()] }]}>Menu</MenuButton>
        <ContextMenu items={[{ label: 'Ben', content: <Mail name="Ben" /> }]}>
          <p id="area">Area</p>
        </ContextMenu>
      </>,
    );

    await open('internal-menu-button');
    shown('[role="menuitem"]')[0]!.click();
    await vi.waitFor(() => expect(line().textContent).toContain('Ada'));

    document.querySelector('#area')!.dispatchEvent(
      new MouseEvent('contextmenu', { bubbles: true, composed: true, cancelable: true, clientX: 40, clientY: 80 }),
    );
    await vi.waitFor(() => expect(shown('.line').some((each) => each.textContent!.includes('Ben'))).toBe(true));
  });

  it('stays in the app\'s own shadow root', async () => {
    const outer = document.createElement('div');
    const shadow = outer.attachShadow({ mode: 'open' });
    const inner = createRoot(shadow);

    document.body.append(outer);
    inner.render(<MenuButton items={[ada()]}>Menu</MenuButton>);
    await open('internal-menu-button');
    await vi.waitFor(() => expect(shown('.line')).toHaveLength(1));

    expect(line().getRootNode()).toBe(shadow);
    inner.unmount();
  });

  it('an icon takes the size of the app\'s CSS', async () => {
    render(<MenuButton items={[{ label: 'One', icon: <svg className="small star" /> }]}>Menu</MenuButton>);
    await open('internal-menu-button');
    await vi.waitFor(() => expect(shown('.star')).toHaveLength(1));

    expect(shown('.star')[0]!.getBoundingClientRect().width).toBe(8);
  });
});

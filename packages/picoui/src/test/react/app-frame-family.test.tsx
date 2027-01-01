import { act, render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import type {
  CardButtonElement,
  CockpitElement,
  LoginElement,
  NavTreeElement,
  StatusViewElement,
  TopBarElement,
} from '../../main/index.js';
import type { NavTreeItem } from '../../main/react/index.js';
import { Cockpit, Login, NavTree, StatusView, TopBar } from '../../main/react/index.js';

const items: readonly NavTreeItem[] = [
  { id: 'home', label: 'Home', href: '/' },
  { id: 'employees', label: 'Employees', href: '/employees', group: 'People' },
];

const settle = () => new Promise((resolve) => setTimeout(resolve));

// A click on a button in an element's shadow root, by its text.
function clickOn(element: HTMLElement, selector: string, text: string): void {
  const button = [...element.shadowRoot!.querySelectorAll<HTMLElement>(selector)].find((each) =>
    each.textContent?.includes(text)
  );

  button!.click();
}

describe('StatusView', () => {
  it('sets the element\'s properties, renders the slots and the extras, and calls onAction', async () => {
    const onAction = vi.fn();
    const { container } = render(
      <StatusView kind="no-results" actionLabel="Clear filters" hint={<b>Hint</b>} onAction={onAction}>
        <code>E-42</code>
      </StatusView>,
    );

    await act(settle);

    const view = container.firstElementChild as StatusViewElement;

    expect(view.kind).toBe('no-results');
    expect(view.layout).toBe('inline');
    expect([...view.children].map((child) => child.slot)).toEqual(['hint', '']);

    view.shadowRoot!.querySelector<HTMLElement>('[part="action"]')!.click();
    expect(onAction).toHaveBeenCalledOnce();
  });
});

describe('Login', () => {
  it('sets the element\'s properties and renders the app\'s form', async () => {
    const signInWith = vi.fn();
    const { container } = render(
      <Login
        heading="Sign in"
        submitLabel="Sign in"
        providers={[{ id: 'acme', label: 'Acme ID' }]}
        signInWith={signInWith}
      >
        <form />
      </Login>,
    );

    await act(settle);

    const login = container.firstElementChild as LoginElement;

    expect(login.heading).toBe('Sign in');
    expect(login.providers).toEqual([{ id: 'acme', label: 'Acme ID' }]);
    expect(login.signInWith).toBe(signInWith);
    expect(login.querySelector('form')).not.toBeNull();
  });
});

describe('NavTree', () => {
  it('sets the element\'s properties; onNavigate is the app\'s router', async () => {
    const onNavigate = vi.fn();
    const { container } = render(
      <NavTree items={items} active="home" onNavigate={onNavigate} topContent={<b>Top</b>} />,
    );

    await act(settle);

    const tree = container.firstElementChild as NavTreeElement;

    expect(tree.items).toBe(items);
    expect(tree.active).toBe('home');
    expect(tree.querySelector('[slot="top"]')!.textContent).toBe('Top');

    clickOn(tree, '.item', 'Employees');
    expect(onNavigate).toHaveBeenCalledWith('employees', '/employees');
  });
});

describe('TopBar', () => {
  it('sets the element\'s properties; onNavigate is the app\'s router', async () => {
    const onNavigate = vi.fn();
    const { container } = render(<TopBar headline="Back Office" items={items} onNavigate={onNavigate} />);

    await act(settle);

    const bar = container.firstElementChild as TopBarElement;

    expect(bar.headline).toBe('Back Office');
    expect(bar.items).toBe(items);

    clickOn(bar, '.tab', 'Home');
    expect(onNavigate).toHaveBeenCalledWith('home', '/');
  });
});

describe('userMenuHeader', () => {
  it('is in the slot of the top bar and of the cockpit', async () => {
    const { container } = render(
      <>
        <TopBar userMenuHeader={<b>Anna</b>} />
        <Cockpit userMenuHeader={<b>Anna</b>} />
      </>,
    );

    await act(settle);

    for (const element of container.children) {
      expect(element.querySelector('[slot="user-menu-header"]')!.textContent).toBe('Anna');
    }
  });
});

describe('Cockpit', () => {
  it('sets the element\'s properties, renders the content; onNavigate and onClose are the app\'s', async () => {
    const onNavigate = vi.fn();
    const onClose = vi.fn();
    const { container } = render(
      <Cockpit
        headline="Back Office"
        items={items}
        open={['home']}
        startPage
        startLabel="Dashboard"
        startIcon={<i className="dashboard" />}
        onNavigate={onNavigate}
        onClose={onClose}
      >
        <main>Content</main>
      </Cockpit>,
    );

    await act(settle);

    const cockpit = container.firstElementChild as CockpitElement;

    expect(cockpit.headline).toBe('Back Office');
    expect(cockpit.startPage).toBe(true);
    expect(cockpit.startLabel).toBe('Dashboard');
    // A React element as the start entry's icon: in the app's DOM, a child of the cockpit.
    expect(cockpit.querySelector('i.dashboard')).not.toBeNull();
    expect(cockpit.querySelector('main')!.textContent).toBe('Content');

    [...cockpit.shadowRoot!.querySelectorAll<CardButtonElement>('.card')].find((cardButton) =>
      cardButton.heading === 'Employees'
    )!
      .click();
    expect(onNavigate).toHaveBeenCalledWith('employees', '/employees');

    cockpit.shadowRoot!.querySelector<HTMLElement>('.task-close')!.click();
    expect(onClose).toHaveBeenCalledWith('home');
  });

  it('leaves the navigation of a nav tree in its content to that', async () => {
    const onNavigate = vi.fn();
    const onInner = vi.fn();
    const { container } = render(
      <Cockpit onNavigate={onNavigate}>
        <NavTree items={items} onNavigate={onInner} />
      </Cockpit>,
    );

    await act(settle);

    const detail = { id: 'home', href: '/' };
    const event = new CustomEvent('navigate', { detail, bubbles: true, composed: true, cancelable: true });

    container.firstElementChild!.lastElementChild!.dispatchEvent(event);
    expect(onInner).toHaveBeenCalledWith('home', '/');
    expect(onNavigate).not.toHaveBeenCalled();
  });
});

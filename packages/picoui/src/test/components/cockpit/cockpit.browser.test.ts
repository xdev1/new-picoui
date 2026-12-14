import { describe, expect, it } from 'vitest';

import type { NavTreeItem } from '../../../main/index.js';
import { CockpitElement } from '../../../main/index.js';

customElements.define('test-browser-cockpit', class extends CockpitElement {});

const ITEMS: readonly NavTreeItem[] = [
  { id: 'home', label: 'Home', href: '#home' },
  { id: 'users', label: 'Users', href: '#users', group: 'Administration' },
];

const wait = (ms = 100) => new Promise((resolve) => setTimeout(resolve, ms));

async function mount(width: string, set: (cockpit: CockpitElement) => void = () => {}): Promise<CockpitElement> {
  const cockpit = document.createElement('test-browser-cockpit') as CockpitElement;

  cockpit.style.cssText = `display: block; width: ${width}; height: 30rem`;
  cockpit.headline = 'Back Office';
  cockpit.items = ITEMS;
  set(cockpit);
  cockpit.innerHTML = '<main style="height: 80rem">Page</main>';
  document.body.replaceChildren(cockpit);
  await wait();

  return cockpit;
}

const one = <T extends HTMLElement = HTMLElement>(cockpit: CockpitElement, selector: string) =>
  cockpit.shadowRoot!.querySelector<T>(selector)!;

describe('the cockpit in the browser', () => {
  it('fills its container; only the content scrolls', async () => {
    const cockpit = await mount('60rem', (each) => {
      each.nav = 'side';
    });
    const content = one(cockpit, '.content');

    expect(one(cockpit, '.frame').dataset.layout).toBe('side');
    expect(Math.round(one(cockpit, '.sidebar').getBoundingClientRect().height)).toBe(480);
    expect(content.scrollHeight).toBeGreaterThan(content.clientHeight);
    expect(getComputedStyle(one(cockpit, '.sidebar')).colorScheme).toBe('dark');
  });

  it('narrow: a head line, and the navigation as a modal drawer that a choice closes', async () => {
    const cockpit = await mount('24rem', (each) => {
      each.nav = 'side';
    });

    cockpit.addEventListener('navigate', (event) => event.preventDefault());

    const drawer = one<HTMLDialogElement>(cockpit, '.drawer');

    expect(one(cockpit, '.frame').dataset.layout).toBe('narrow');
    expect(one(cockpit, '.head-title').textContent).toBe('Back Office');
    expect(drawer.open).toBe(false);

    one(cockpit, '.head .icon-button').click();
    await wait();
    expect(drawer.open).toBe(true);
    expect(drawer.matches(':modal')).toBe(true);

    const tree = one(cockpit, '.drawer .tree');

    tree.shadowRoot!.querySelector<HTMLElement>('a[href="#users"]')!.click();
    await wait();
    expect(drawer.open).toBe(false);

    // Escape closes it too.
    one(cockpit, '.head .icon-button').click();
    await wait();
    drawer.dispatchEvent(new Event('cancel'));
    drawer.close();
    await wait();
    expect(one(cockpit, '.head .icon-button').getAttribute('aria-expanded')).toBe('false');

    cockpit.style.width = '60rem';
    await wait();
    expect(one(cockpit, '.frame').dataset.layout).toBe('side');
    expect(one(cockpit, '.drawer')).toBeNull();
  });
});

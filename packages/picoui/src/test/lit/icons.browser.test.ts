import { html } from 'lit';
import { describe, expect, it, vi } from 'vitest';

import type { MenuButtonElement, NavTreeElement } from '../../main/index.js';
import type { MenuEntry, NavTreeItem } from '../../main/lit/index.js';
// The renderer: an app that takes nothing else of the entry imports it for its effect.
import '../../main/lit/index.js';
import { deepAll } from '../deep-all.js';
import { mount } from './helpers.js';

const star = (name: string) => html`<svg class="star" data-name=${name}></svg>`;
const itemsOf = (name: string): NavTreeItem[] => [{ id: 'a', label: 'A', href: '#a', icon: star(name) }];
const stars = () => deepAll<SVGElement>('.star');

describe('a template as an icon or an item\'s content', () => {
  it('is rendered as an icon, updated in place and removed', async () => {
    const warn = vi.spyOn(console, 'warn');
    let name = 'one';
    const host = await mount(() => () => html`<ui-nav-tree .items=${itemsOf(name)}></ui-nav-tree>`);

    await vi.waitFor(() => expect(stars()).toHaveLength(1));

    const [first] = stars();

    expect(first!.getBoundingClientRect().width).toBeGreaterThan(0);

    name = 'two';
    host.requestUpdate();
    await vi.waitFor(() => expect(first!.dataset['name']).toBe('two'));
    expect(stars()).toEqual([first]);

    host.find<NavTreeElement>('ui-nav-tree').items = [];
    await vi.waitFor(() => expect(stars()).toHaveLength(0));
    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
  });

  it('is rendered as a menu item\'s content once the menu opens', async () => {
    const items: MenuEntry[] = [{ label: 'Jane', content: html`<strong class="person">Jane</strong>` }];
    const host = await mount(() => () => html`<ui-menu-button .items=${items}>People</ui-menu-button>`);

    host.find<MenuButtonElement>('ui-menu-button').shadowRoot!.querySelector('button')!.click();
    await vi.waitFor(() => expect(deepAll('.person').map((each) => each.textContent)).toEqual(['Jane']));
  });
});

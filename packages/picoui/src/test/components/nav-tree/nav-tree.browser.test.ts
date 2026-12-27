import { describe, expect, it } from 'vitest';

import { NavTreeElement } from '../../../main/index.js';

customElements.define('browser-nav-tree', class extends NavTreeElement {});

const icon = 'url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 24 24%27/%3E")';

const frames = (count = 2) =>
  new Promise<void>((resolve) => {
    const step = (left: number) => (left === 0 ? resolve() : requestAnimationFrame(() => step(left - 1)));

    step(count);
  });

describe('NavTreeElement in the browser', () => {
  it('keeps the wheel to its list only while that scrolls', async () => {
    const items = Array.from(
      { length: 30 },
      (_, index) => ({ id: `item-${index}`, label: `Item ${index}`, href: '#' }),
    );
    document.body.innerHTML = '<browser-nav-tree></browser-nav-tree>';

    const tree = document.querySelector<NavTreeElement>('browser-nav-tree')!;
    const behavior = () => getComputedStyle(tree.shadowRoot!.querySelector('.scroll')!).overscrollBehaviorY;

    // As high as its items: the wheel is the scroll area's around it.
    tree.items = items;
    await frames(4);
    expect(behavior()).toBe('auto');

    tree.style.cssText = 'display: flex; flex-direction: column; height: 200px';
    await frames(4);
    expect(behavior()).toBe('none');

    tree.items = items.slice(0, 2);
    await frames(4);
    expect(behavior()).toBe('auto');
  });

  it('shows the active item in the accent, or in the text color with selection-appearance="neutral"', async () => {
    document.body.innerHTML = '<browser-nav-tree active="home" style="color: rgb(1, 2, 3)"></browser-nav-tree>';

    const tree = document.querySelector<NavTreeElement>('browser-nav-tree')!;

    tree.items = [{ id: 'home', label: 'Home', href: '#' }];
    await frames();

    const item = tree.shadowRoot!.querySelector('.item')!;
    // At once, without the transition of the colors.
    const settle = () => item.getAnimations().forEach((animation) => animation.finish());

    settle();
    expect(getComputedStyle(item).color).not.toBe('rgb(1, 2, 3)');

    tree.selectionAppearance = 'neutral';
    await frames();
    settle();
    expect(getComputedStyle(item).color).toBe('rgb(1, 2, 3)');
    expect(getComputedStyle(item, '::before').backgroundColor).toBe('rgb(1, 2, 3)');
    expect(getComputedStyle(item).backgroundColor).not.toBe('rgba(0, 0, 0, 0)');
  });

  it('puts the icon and the text of an item without a folder in line with a folder\'s beside it', async () => {
    document.body.innerHTML = '<browser-nav-tree style="width: 300px"></browser-nav-tree>';

    const tree = document.querySelector<NavTreeElement>('browser-nav-tree')!;

    tree.items = [
      { id: 'a', label: 'A', href: '#a', icon: icon, folder: 'Folder' },
      { id: 'b', label: 'B', href: '#b', icon: icon },
      { id: 'c', label: 'C', href: '#c', icon: icon },
    ];
    tree.folders = [{ name: 'Folder', icon: icon }];
    await frames();

    const root = tree.shadowRoot!;
    const left = (selector: string) => root.querySelector(selector)!.getBoundingClientRect().left;

    expect(left('[data-aligned] .item .icon')).toBeCloseTo(left('.folder-toggle .icon'), 0);
    expect(left('[data-aligned] .item-label')).toBeCloseTo(left('.folder-name'), 0);
  });

  it('indents a folder\'s items a level: their icons a bit before the folder\'s text, the guide line below its chevron', async () => {
    document.body.innerHTML = '<browser-nav-tree style="width: 300px"></browser-nav-tree>';

    const tree = document.querySelector<NavTreeElement>('browser-nav-tree')!;

    tree.items = [
      { id: 'a', label: 'A', href: '#a', icon: icon, folder: 'Folder' },
      { id: 'b', label: 'B', href: '#b', icon: icon, folder: 'Folder' },
    ];
    tree.folders = [{ name: 'Folder', icon: icon }];
    tree.active = 'b';
    await frames();

    const root = tree.shadowRoot!;
    const box = (selector: string) => root.querySelector(selector)!.getBoundingClientRect();
    const chevron = box('.folder-toggle .chevron');
    const line = root.querySelector('.folder-list > li')!;
    const lineLeft = box('.folder-list > li').left + Number.parseFloat(getComputedStyle(line, '::after').left);

    // 0.25em before it.
    expect(box('.folder-name').left - box('.folder-list .item .icon').left).toBeCloseTo(4, 0);
    expect(box('.folder-list .item[aria-current] .icon').left).toBeCloseTo(box('.folder-list .item .icon').left, 0);
    expect(lineLeft).toBeCloseTo(chevron.left + chevron.width / 2, -0.5);
  });

  it('leaves the items of a group without folders as they are', async () => {
    document.body.innerHTML = '<browser-nav-tree style="width: 300px"></browser-nav-tree>';

    const tree = document.querySelector<NavTreeElement>('browser-nav-tree')!;

    tree.items = [{ id: 'a', label: 'A', href: '#a', icon: icon }];
    await frames();

    expect(tree.shadowRoot!.querySelector('[data-aligned]')).toBeNull();
  });
});

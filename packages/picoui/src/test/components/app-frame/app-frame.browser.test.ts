import { describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';

import type { AppFrameNav } from '../../../main/index.js';
import { AppFrameElement } from '../../../main/index.js';

customElements.define('test-browser-app-frame', class extends AppFrameElement {});

const frames = (count = 3) =>
  new Promise<void>((resolve) => {
    const step = (left: number) => (left === 0 ? resolve() : requestAnimationFrame(() => step(left - 1)));

    step(count);
  });

async function mount(width: string, crumbs = true, nav: AppFrameNav = 'tabs'): Promise<AppFrameElement> {
  const frame = document.createElement('test-browser-app-frame') as AppFrameElement;

  frame.style.width = width;
  frame.nav = nav;
  frame.heading = 'Board Manager';
  frame.active = 'boards';
  frame.back = {};

  frame.modules = [
    { id: 'overview', label: 'Overview', href: '#/' },
    { id: 'boards', label: 'Boards', href: '#/boards' },
  ];

  frame.crumbs = crumbs
    ? [{ label: 'Boards', href: '#/boards' }, { label: 'Supervisory Board' }, { label: 'Meeting' }]
    : [];

  frame.innerHTML = '<svg slot="icon"></svg><main>Content</main>';
  document.body.replaceChildren(frame);
  await frames();

  return frame;
}

const shown = (frame: AppFrameElement, selector: string) =>
  [...frame.shadowRoot!.querySelectorAll<HTMLElement>(selector)].filter((element) => element.checkVisibility());

// The crumbs shown: in the frame's breadcrumb, an element of this package.
const shownCrumbs = (frame: AppFrameElement) =>
  [...frame.shadowRoot!.querySelector('.crumbs')!.shadowRoot!.querySelectorAll<HTMLElement>('.crumb')].filter((
    crumb,
  ) => crumb.checkVisibility());

describe('the app frame\'s header, by its own width', () => {
  it('wide: the tabs, Back and Forward, the whole breadcrumb', async () => {
    const frame = await mount('1000px');

    expect(shown(frame, '.tab')).toHaveLength(2);
    expect(shown(frame, '.modules-menu')).toHaveLength(0);
    expect(shown(frame, '.step')).toHaveLength(2);
    expect(shownCrumbs(frame).map((crumb) => crumb.textContent)).toEqual([
      'Home',
      'Boards',
      'Supervisory Board',
      'Meeting',
    ]);
  });

  it('narrow: the modules as one menu; narrower, no Back and Forward', async () => {
    const narrow = await mount('800px');

    expect(shown(narrow, '.tab')).toHaveLength(0);
    expect(shown(narrow, '.modules-menu')).toHaveLength(1);
    expect(shown(narrow, '.step')).toHaveLength(2);

    // The header is 2em narrower than the frame.
    const narrower = await mount('640px');

    expect(shown(narrower, '.step')).toHaveLength(0);
    expect(shown(narrower, '.title')).toHaveLength(1);
  });

  it('a phone: one row with the crumb before the current one and the current page', async () => {
    const frame = await mount('400px');
    const crumbs = shownCrumbs(frame);

    expect(crumbs.map((crumb) => crumb.textContent)).toEqual(['Supervisory Board', 'Meeting']);
    expect(shown(frame, '.title, .tile')).toHaveLength(0);
    expect(shown(frame, '.modules-menu')).toHaveLength(1);
    expect(shown(frame, '.modules-label')).toHaveLength(0);

    // One row: the crumbs beside the modules' menu.
    const top = (selector: string) => shown(frame, selector)[0]!.getBoundingClientRect();

    expect(
      Math.abs(
        top('.crumbs').top + top('.crumbs').height / 2 - (top('.modules-menu').top + top('.modules-menu').height / 2),
      ),
    )
      .toBeLessThan(4);
  });

  it('a phone, on the start page: the icon and the title, no breadcrumb', async () => {
    const frame = await mount('400px', false);

    expect(shown(frame, '.title, .tile')).toHaveLength(2);
    expect(shownCrumbs(frame)).toHaveLength(0);
  });

  it('the content fills the rest of the frame\'s height', async () => {
    const frame = await mount('1000px');

    frame.style.height = '400px';
    await frames();

    const main = frame.querySelector('main')!.getBoundingClientRect();

    expect(Math.round(main.bottom)).toBe(Math.round(frame.getBoundingClientRect().bottom));
    expect(main.height).toBeGreaterThan(250);
  });
});

describe('the app frame\'s column of nav="tree", by its own width', () => {
  async function mountTree(width: string, collapsed = false): Promise<AppFrameElement> {
    const frame = await mount(width);

    frame.nav = 'tree';
    frame.collapsed = collapsed;
    await frames();

    return frame;
  }

  it('wide: the nav tree, and the button that switches the rail', async () => {
    const frame = await mountTree('1100px');

    expect(shown(frame, '.side .tree')).toHaveLength(1);
    expect(shown(frame, '.collapse')).toHaveLength(1);
    expect(shown(frame, '.tab')).toHaveLength(0);
    expect(frame.shadowRoot!.querySelector<HTMLElement>('.side')!.getBoundingClientRect().width).toBeCloseTo(208, 0);
  });

  it('wide: modules with a folder hang on a guide line from the middle of the icon', async () => {
    const frame = await mount('1100px', true, 'tree');

    frame.modules = [
      { id: 'boards', label: 'Boards', href: '#/boards' },
      { id: 'people', label: 'People', children: [{ id: 'members', label: 'Members', href: '#/members' }] },
    ];

    await frames();

    const tile = frame.shadowRoot!.querySelector('.side .tile')!.getBoundingClientRect();
    const row = frame.shadowRoot!.querySelector('.side .tree')!.shadowRoot!.querySelector('.folder-list > li')!;
    const line = row.getBoundingClientRect().left + Number.parseFloat(getComputedStyle(row, '::after').left);

    expect(Math.abs(line - (tile.left + tile.width / 2))).toBeLessThanOrEqual(1);
    expect(getComputedStyle(frame.shadowRoot!.querySelector('.side-head')!).borderBottomWidth).toBe('0px');
  });

  it('wide: modules without folders are a plain list, in line with the icon and the title', async () => {
    const frame = await mount('1100px', true, 'tree');

    frame.modules = [{ id: 'boards', label: 'Boards', href: '#/boards', icon: 'url("data:image/svg+xml,<svg/>")' }];
    await frames();

    const middle = (element: Element) => {
      const { left, width } = element.getBoundingClientRect();

      return left + width / 2;
    };
    const textLeft = (element: Element) => {
      const range = document.createRange();

      range.selectNodeContents(element);

      return range.getBoundingClientRect().left;
    };
    const tree = frame.shadowRoot!.querySelector('.side .tree')!.shadowRoot!;

    expect(tree.querySelector('.folder-list')).toBeNull();
    // The headline: a line below it, at the header's height and a bit wider than the rows, and the icon in the accent.
    expect(frame.shadowRoot!.querySelector('.side-head')!.getBoundingClientRect().bottom)
      .toBe(frame.shadowRoot!.querySelector('.line')!.getBoundingClientRect().bottom);
    expect(Number.parseFloat(getComputedStyle(frame.shadowRoot!.querySelector('.side-head')!, '::after').width))
      .toBeCloseTo(tree.querySelector('.item')!.getBoundingClientRect().width + 8, 0);
    expect(getComputedStyle(frame.shadowRoot!.querySelector('.side .tile')!).color).not.toBe(
      getComputedStyle(frame).color,
    );
    expect(Math.abs(middle(tree.querySelector('.icon')!) - middle(frame.querySelector('svg')!))).toBeLessThanOrEqual(1);
    expect(
      Math.abs(
        textLeft(tree.querySelector('.item-label')!) - textLeft(frame.shadowRoot!.querySelector('.side .title')!),
      ),
    )
      .toBeLessThanOrEqual(1);
  });

  it('the icon: in the accent beside the tabs, without a ground, in line with the content', async () => {
    const frame = await mount('1100px');
    const tile = frame.shadowRoot!.querySelector('.tile')!;
    const icon = frame.querySelector('svg')!.getBoundingClientRect();

    expect(getComputedStyle(tile).backgroundColor).toBe('rgba(0, 0, 0, 0)');
    expect(getComputedStyle(tile).color).not.toBe(getComputedStyle(frame).color);
    expect(icon.left).toBeCloseTo(frame.shadowRoot!.querySelector('.content')!.getBoundingClientRect().left, 0);
  });

  it('wide: above modules with a folder, the icon in the text color, without a ground', async () => {
    const frame = await mount('1100px', true, 'tree');

    frame.modules = [{ id: 'people', label: 'People', children: [{ id: 'a', label: 'A', href: '#/a' }] }];
    await frames();

    const tile = getComputedStyle(frame.shadowRoot!.querySelector('.side .tile')!);

    expect(tile.backgroundColor).toBe('rgba(0, 0, 0, 0)');
    expect(tile.color).toBe(getComputedStyle(frame).color);
  });

  it('the room at the sides is the frame\'s: beside the header and the content, not around the column', async () => {
    const sides = (frame: AppFrameElement, selector: string) => {
      const outer = frame.getBoundingClientRect();
      const inner = frame.shadowRoot!.querySelector(selector)!.getBoundingClientRect();

      return [inner.left - outer.left, outer.right - inner.right];
    };

    const tabs = await mount('1000px');

    expect(sides(tabs, '.header')).toEqual([16, 16]);
    expect(sides(tabs, '.content')).toEqual([16, 16]);

    const rail = await mountTree('1100px', true);

    expect(sides(rail, '.side')[0]).toBe(0);
    expect(sides(rail, '.content')).toEqual([48 + 16, 16]);
    // The line below the header is nearer to the edges.
    expect(sides(rail, '.line')).toEqual([48 + 8, 8]);
  });

  it('wide and collapsed: the rail', async () => {
    const frame = await mountTree('1100px', true);

    expect(shown(frame, '.rail-item')).toHaveLength(2);
    expect(frame.shadowRoot!.querySelector<HTMLElement>('.side')!.getBoundingClientRect().width).toBeCloseTo(48, 0);
  });

  it('keeps the focus on the column button, which the rail has on top in place of the icon', async () => {
    const frame = await mountTree('1100px');
    const button = () => frame.shadowRoot!.querySelector<HTMLElement>('.collapse')!;

    for (const collapsed of [true, false]) {
      button().focus();
      button().click();
      await frames(6);

      expect(frame.collapsed).toBe(collapsed);
      expect(frame.shadowRoot!.activeElement).toBe(button());
      expect(shown(frame, '.side-head .collapse')).toHaveLength(1);
      expect(shown(frame, '.side-head .tile')).toHaveLength(collapsed ? 0 : 1);
    }
  });

  it('the open column is resized by its edge: keys, a drag, a double click, within its limits', async () => {
    const frame = await mountTree('1100px');
    const side = () => frame.shadowRoot!.querySelector<HTMLElement>('.side')!.getBoundingClientRect();
    const edge = () => frame.shadowRoot!.querySelector<HTMLElement>('.divider-handle')!;
    const resized = vi.fn();
    const press = (key: string) => edge().dispatchEvent(new KeyboardEvent('keydown', { key, cancelable: true }));

    frame.addEventListener('resize', resized);
    expect(Math.abs(edge().getBoundingClientRect().right - side().right)).toBeLessThanOrEqual(1);

    press('ArrowRight');
    await frames();
    expect([frame.sidebarWidth, Math.round(side().width)]).toEqual(['14em', 224]);

    press('Home');
    await frames();
    expect(Math.round(side().width)).toBe(160);

    press('End');
    await frames();
    expect(Math.round(side().width)).toBe(550);

    edge().dispatchEvent(new MouseEvent('dblclick'));
    await frames();
    expect(frame.sidebarWidth).toBe('13em');
    expect(resized).toHaveBeenCalledTimes(4);

    // Onto the frame itself: its content takes no pointer while the edge is dragged.
    await userEvent.dragAndDrop(edge(), frame, { targetPosition: { x: 300, y: 100 } });
    await frames();
    expect(Math.abs(side().width - 300)).toBeLessThanOrEqual(8);
    expect(resized).toHaveBeenCalledTimes(5);

    frame.collapsed = true;
    await frames();
    expect(edge()).toBeNull();
  });

  it('fades the content in when another module is active, not at first', async () => {
    const frame = await mount('1100px');
    const content = () => frame.shadowRoot!.querySelector<HTMLElement>('.content')!;

    expect(content().getAnimations()).toHaveLength(0);

    // Reading the shadow root renders the change.
    frame.active = 'overview';

    const [animation] = content().getAnimations();

    expect(Number(getComputedStyle(content()).opacity)).toBeLessThan(1);
    animation!.finish();
    expect(getComputedStyle(content()).opacity).toBe('1');

    // Another change of the frame fades nothing.
    frame.heading = 'Boards';
    expect(content().getAnimations()).toHaveLength(0);
  });

  it('slides when the column opens or closes, not when the frame\'s width changes it', async () => {
    const frame = await mountTree('1100px');
    const side = () => frame.shadowRoot!.querySelector<HTMLElement>('.side')!;

    expect(side().getAnimations()).toHaveLength(0);

    // Reading the shadow root renders the change.
    frame.collapsed = true;

    const [animation] = side().getAnimations();

    expect(side().getBoundingClientRect().width).toBeGreaterThan(48);
    await animation!.finished;
    expect(side().getBoundingClientRect().width).toBeCloseTo(48, 0);

    frame.collapsed = false;
    await Promise.all(side().getAnimations().map((each) => each.finished));
    expect(side().getBoundingClientRect().width).toBeCloseTo(208, 0);

    frame.style.width = '900px';
    await frames(4);
    expect(shown(frame, '.rail-item')).toHaveLength(2);
    expect(side().getAnimations()).toHaveLength(0);
  });

  it('the rail: a folder\'s icon in the middle of its button, like a module\'s', async () => {
    const frame = await mountTree('1100px', true);

    frame.modules = [
      { id: 'boards', label: 'Boards', href: '#/boards' },
      { id: 'people', label: 'People', children: [{ id: 'members', label: 'Members', href: '#/members' }] },
    ];

    await frames();

    for (const button of shown(frame, '.rail-item, .rail-folder')) {
      const outer = button.getBoundingClientRect();
      const mark = button.querySelector('.rail-initials')!.getBoundingClientRect();

      expect(mark.left + mark.width / 2).toBeCloseTo(outer.left + outer.width / 2, 0);
      expect(mark.top + mark.height / 2).toBeCloseTo(outer.top + outer.height / 2, 0);
    }

    expect(shown(frame, '.rail-folder')).toHaveLength(1);
  });

  it('below 64em: always the rail, without its button', async () => {
    const frame = await mountTree('900px');

    expect(shown(frame, '.rail-item')).toHaveLength(2);
    expect(shown(frame, '.collapse')).toHaveLength(0);
  });

  it('measures the header beside the rail, not beside the open column before it: the whole breadcrumb', async () => {
    // Beside the open column the header would be a phone's (800 - 208 - 32 pixels).
    const frame = await mount('800px', true, 'tree');

    expect(shown(frame, '.rail-item')).toHaveLength(2);
    expect(shownCrumbs(frame).map((crumb) => crumb.textContent)).toEqual(['Boards', 'Supervisory Board', 'Meeting']);
  });

  it('below 45em: no column, the tabs\' narrow header', async () => {
    const frame = await mountTree('600px');

    expect(frame.shadowRoot!.querySelector('.side')).toBeNull();
    expect(shown(frame, '.modules-menu')).toHaveLength(1);
  });
});

describe('the app frame with nav="rail", by its own width', () => {
  it('the title as the way home: whole, its text in line with the content, with an icon of the app or not', async () => {
    const frame = await mount('1100px', true, 'rail');
    const home = frame.shadowRoot!.querySelector<HTMLElement>('.home')!;
    const text = document.createRange();
    const content = frame.shadowRoot!.querySelector('.content')!.getBoundingClientRect().left;

    text.selectNodeContents(home);
    expect(home.scrollWidth).toBe(home.clientWidth);
    expect(text.getBoundingClientRect().left).toBeCloseTo(content, 0);
    // A rail that opens shows no icon of the app.
    expect(frame.querySelector('svg')!.checkVisibility()).toBe(false);

    frame.querySelector('svg')!.remove();
    await frames();
    expect(text.getBoundingClientRect().left).toBeCloseTo(content, 0);
  });

  it('nav="rail": the three lines turn into an × while the rail is open', async () => {
    const frame = await mount('800px', true, 'rail');

    const button = frame.shadowRoot!.querySelector<HTMLElement>('.rail-toggle')!;
    const lines = button.querySelector<HTMLElement>('.menu-icon-lines')!;
    const turned = () => Promise.all(lines.getAnimations({ subtree: true }).map((animation) => animation.finished));
    const [upper, lower] = ['::before', '::after'].map((part) => () =>
      new DOMMatrix(getComputedStyle(lines, part).transform)
    );

    expect(upper!().b).toBe(0);
    expect(upper!().f).toBeCloseTo(-5, 0);
    expect(lower!().f).toBeCloseTo(5, 0);

    button.click();
    await frames();
    await turned();

    // Both on the middle line, crossed.
    expect(frame.shadowRoot!.querySelector('.menu-icon-lines')).toBe(lines);
    expect([upper!().f, lower!().f]).toEqual([0, 0]);
    expect(upper!().b).toBeCloseTo(Math.SQRT1_2, 3);
    expect(lower!().b).toBeCloseTo(-Math.SQRT1_2, 3);
    expect(getComputedStyle(lines).backgroundColor).toBe('rgba(0, 0, 0, 0)');

    button.click();
    await frames();
    await turned();
    expect(upper!().b).toBe(0);
  });

  it.each(['rail', 'tree'] as const)('nav="%s", narrow: opened, it lies over the content, which stays', async (nav) => {
    const frame = await mount('800px', true, nav);
    const button = () => frame.shadowRoot!.querySelector<HTMLElement>('.rail-toggle')!;
    const boxOf = (element: Element) => element.getBoundingClientRect();
    const main = frame.shadowRoot!.querySelector('.main')!;
    const side = frame.shadowRoot!.querySelector<HTMLElement>('.side-modules')!;
    const [before, icon] = [boxOf(main), boxOf(frame.querySelector('svg')!)];
    const slid = () => Promise.all(side.getAnimations().map((animation) => animation.finished));

    button().focus();
    button().click();
    // While it slides, too.
    expect(boxOf(button()).left).toBeGreaterThanOrEqual(0);
    expect(boxOf(main)).toEqual(before);
    await slid();
    expect(boxOf(side).width).toBeCloseTo(208, 0);
    expect(boxOf(main)).toEqual(before);
    expect(boxOf(frame.querySelector('svg')!).left).toBeCloseTo(icon.left, 0);

    // Below the header's line, and on top of what the app's content raises.
    expect(boxOf(side).top).toBeCloseTo(boxOf(frame.shadowRoot!.querySelector('.line')!).bottom, 0);
    const raised = frame.querySelector<HTMLElement>('main')!;

    raised.style.cssText = 'position: relative; z-index: 9;';
    expect(frame.shadowRoot!.elementFromPoint(boxOf(side).left + 180, boxOf(side).top + 40)!.closest('.side-modules'))
      .toBe(side);

    expect(frame.shadowRoot!.activeElement).toBe(button());

    // The focus leaves it: closed.
    const outside = frame.shadowRoot!.querySelector<HTMLElement>('.step')!;

    outside.focus({ preventScroll: true });
    await frames();
    await slid();
    expect(button().getAttribute('aria-expanded')).toBe('false');
    expect(boxOf(side).width).toBeCloseTo(47, 0);
    expect(boxOf(main)).toEqual(before);
  });

  it('the rail from 45em, else the tabs\' narrow header; nothing slides', async () => {
    const frame = await mount('1100px', true, 'rail');
    const side = () => frame.shadowRoot!.querySelector<HTMLElement>('.side');

    expect(side()!.getBoundingClientRect().width).toBeCloseTo(48, 0);

    frame.active = 'overview';
    expect(side()!.getAnimations()).toHaveLength(0);

    frame.nav = 'tree';
    expect(side()!.getAnimations()).toHaveLength(0);
    expect(side()!.getBoundingClientRect().width).toBeCloseTo(208, 0);

    frame.nav = 'rail';
    frame.style.width = '800px';
    await frames();
    expect(shown(frame, '.rail-item')).toHaveLength(2);

    frame.style.width = '600px';
    await frames();
    expect(side()).toBeNull();
    expect(shown(frame, '.modules-menu')).toHaveLength(1);
  });
});

describe('the app frame with nav="auto", by its own width', () => {
  async function mountAuto(width: string): Promise<AppFrameElement> {
    const frame = await mount(width);

    frame.nav = 'auto';
    await frames();

    return frame;
  }

  it('from 64em: the column, with its button', async () => {
    const frame = await mountAuto('1100px');

    expect(shown(frame, '.side .tree')).toHaveLength(1);
    expect(shown(frame, '.collapse')).toHaveLength(1);
    expect(shown(frame, '.tab')).toHaveLength(0);
  });

  it('below 64em: the tabs, no rail', async () => {
    const frame = await mountAuto('960px');

    expect(frame.shadowRoot!.querySelector('.side')).toBeNull();
    expect(shown(frame, '.tab')).toHaveLength(2);
  });

  it('keeps the app\'s icon when the column comes and goes', async () => {
    const frame = await mountAuto('1100px');

    for (const width of ['960px', '1100px', '960px']) {
      frame.style.width = width;
      await frames(6);

      expect(shown(frame, '.tile')).toHaveLength(1);
    }

    frame.querySelector('svg')!.remove();
    await frames();

    expect(shown(frame, '.tile')).toHaveLength(0);
  });

  it('below 56em: the tabs\' menu', async () => {
    const frame = await mountAuto('800px');

    expect(frame.shadowRoot!.querySelector('.side')).toBeNull();
    expect(shown(frame, '.modules-menu')).toHaveLength(1);
  });
});

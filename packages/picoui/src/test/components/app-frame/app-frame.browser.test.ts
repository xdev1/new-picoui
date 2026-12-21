import { describe, expect, it } from 'vitest';

import { AppFrameElement } from '../../../main/index.js';

customElements.define('test-browser-app-frame', class extends AppFrameElement {});

const frames = (count = 3) =>
  new Promise<void>((resolve) => {
    const step = (left: number) => (left === 0 ? resolve() : requestAnimationFrame(() => step(left - 1)));

    step(count);
  });

async function mount(width: string, crumbs = true): Promise<AppFrameElement> {
  const frame = document.createElement('test-browser-app-frame') as AppFrameElement;

  frame.style.width = width;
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

    const narrower = await mount('620px');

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
    expect(frame.shadowRoot!.querySelector<HTMLElement>('.side')!.getBoundingClientRect().width).toBeCloseTo(232, 0);
  });

  it('wide and collapsed: the rail', async () => {
    const frame = await mountTree('1100px', true);

    expect(shown(frame, '.rail-item')).toHaveLength(2);
    expect(frame.shadowRoot!.querySelector<HTMLElement>('.side')!.getBoundingClientRect().width).toBeCloseTo(56, 0);
  });

  it('below 64em: always the rail, without its button', async () => {
    const frame = await mountTree('900px');

    expect(shown(frame, '.rail-item')).toHaveLength(2);
    expect(shown(frame, '.collapse')).toHaveLength(0);
  });

  it('below 45em: no column, the tabs\' narrow header', async () => {
    const frame = await mountTree('600px');

    expect(frame.shadowRoot!.querySelector('.side')).toBeNull();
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

  it('below 56em: the tabs\' menu', async () => {
    const frame = await mountAuto('800px');

    expect(frame.shadowRoot!.querySelector('.side')).toBeNull();
    expect(shown(frame, '.modules-menu')).toHaveLength(1);
  });
});

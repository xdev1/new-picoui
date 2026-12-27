import { afterEach, describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';

import type { ListDetailItem } from '../../../main/index.js';
import { ListDetailElement } from '../../../main/index.js';

customElements.define('sized-list-detail', class extends ListDetailElement {});

const items: readonly ListDetailItem[] = Array.from({ length: 40 }, (_, index) => ({
  id: `item-${index}`,
  label: `Entry ${index}`,
}));

afterEach(() => {
  document.body.replaceChildren();
});

async function mount(width: number, selected = ''): Promise<ListDetailElement> {
  document.body.innerHTML = `
    <div style="width: ${width}px">
      <sized-list-detail style="height: 300px" selected="${selected}">
        <div id="content" style="height: 900px">Content</div>
        <p id="empty" slot="empty">Nothing</p>
      </sized-list-detail>
    </div>`;

  const list = document.querySelector('sized-list-detail') as ListDetailElement;

  list.items = items;
  await resized();

  return list;
}

// The observer of the element's size runs with a frame.
const resized = () => new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve)));

const find = (list: ListDetailElement, selector: string) => list.shadowRoot!.querySelector<HTMLElement>(selector)!;
const entry = (list: ListDetailElement, index: number) => find(list, `[data-id="item-${index}"]`);
const isShown = (element: Element) => element.checkVisibility();
const content = () => document.querySelector('#content')!;

describe('ListDetailElement in the browser', () => {
  it('has the list beside the content, each scrolling on its own', async () => {
    const list = await mount(900, 'item-0');
    const [side, detail, scroll] = [find(list, '.list'), find(list, '.detail'), find(list, '.scroll')];

    expect(side.getBoundingClientRect()).toMatchObject({ width: 320, height: 300 });
    // The rest, without the line between the two.
    expect(detail.getBoundingClientRect()).toMatchObject({ width: 579, height: 300 });
    expect(scroll.scrollHeight).toBeGreaterThan(scroll.clientHeight);
    expect(detail.scrollHeight).toBeGreaterThanOrEqual(900);

    list.listWidth = '200px';
    await new Promise(requestAnimationFrame);

    expect(find(list, '.list').getBoundingClientRect().width).toBe(200);
  });

  it('lets the user drag the line between the sides while `resizable`, within its limits', async () => {
    const list = await mount(900, 'item-0');
    const divider = () => find(list, '.layout').shadowRoot!.querySelector<HTMLElement>('.divider')!;
    const widthOf = () => Math.round(find(list, '.list').getBoundingClientRect().width);
    const onResize = vi.fn();

    const drag = (to: number) => {
      const at = divider().getBoundingClientRect().left;
      const options = { bubbles: true, composed: true, pointerId: 1, button: 0, clientY: 100 };

      divider().dispatchEvent(new PointerEvent('pointerdown', { ...options, clientX: at }));
      divider().dispatchEvent(new PointerEvent('pointermove', { ...options, clientX: to }));
      divider().dispatchEvent(new PointerEvent('pointerup', { ...options, clientX: to }));
    };

    list.addEventListener('resize', onResize);

    // Not `resizable`: only a line.
    drag(500);

    expect([widthOf(), list.listWidth, divider().tabIndex]).toEqual([320, '20em', -1]);

    list.resizable = true;
    await resized();
    drag(500);

    expect([widthOf(), list.listWidth, list.getAttribute('list-width')]).toEqual([500, '31.25em', '31.25em']);
    expect(onResize).toHaveBeenCalledTimes(1);

    // Never narrower than 10em, never wider than 70% of the element.
    drag(20);

    expect(widthOf()).toBe(160);

    drag(880);

    expect(widthOf()).toBe(630);
  });

  it('scrolls the list, not the page, to the entry the app chooses', async () => {
    const list = await mount(900);

    list.selected = 'item-39';

    const box = find(list, '.scroll').getBoundingClientRect();

    expect(entry(list, 39).getBoundingClientRect().bottom).toBeLessThanOrEqual(box.bottom + 1);
    expect(document.scrollingElement!.scrollTop).toBe(0);
  });

  it('starts at its top with entries that are all other ones, and stays with some of the same', async () => {
    const list = await mount(900);
    const scroll = find(list, '.scroll');

    scroll.scrollTop = 100;
    list.items = items.slice(0, -1);

    // Reading the shadow root renders.
    expect(find(list, '.scroll').scrollTop).toBe(100);

    list.items = items.map((item) => ({ ...item, id: `other-${item.id}` }));

    expect(find(list, '.scroll').scrollTop).toBe(0);
  });

  it('shows one side at a time in a narrow place, the focus going along', async () => {
    const list = await mount(400);

    expect([isShown(entry(list, 0)), isShown(content())]).toEqual([true, false]);
    expect(isShown(document.querySelector('#empty')!)).toBe(false);

    await userEvent.click(entry(list, 1));

    expect([list.selected, isShown(entry(list, 1)), isShown(content())]).toEqual(['item-1', false, true]);
    expect(list.shadowRoot!.activeElement).toBe(find(list, '.back'));

    await userEvent.keyboard('{Enter}');

    expect([list.selected, isShown(entry(list, 1)), isShown(content())]).toEqual(['', true, false]);
    expect(list.shadowRoot!.activeElement).toBe(entry(list, 1));

    // The arrows only move: choosing would take the list away.
    await userEvent.keyboard('{ArrowDown}');

    expect([list.selected, list.shadowRoot!.activeElement]).toEqual(['', entry(list, 2)]);

    await userEvent.keyboard('{Enter}');

    expect(list.selected).toBe('item-2');
  });

  it('stays on the content when the app cancels the way back', async () => {
    const list = await mount(400, 'item-3');

    list.addEventListener('select', (event) => event.preventDefault());
    await userEvent.click(find(list, '.back'));

    expect([list.selected, isShown(content())]).toEqual(['item-3', true]);
  });

  it('has both sides again once there is room', async () => {
    const list = await mount(400, 'item-3');

    list.parentElement!.style.width = '900px';
    await resized();

    expect([isShown(entry(list, 0)), isShown(content())]).toEqual([true, true]);
    expect(list.shadowRoot!.querySelector('.back')).toBe(null);
  });
});

import { afterEach, describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';

import { SplitPanelElement } from '../../../main/index.js';

customElements.define('sized-split-panel', class extends SplitPanelElement {});

afterEach(() => {
  document.body.replaceChildren();
});

async function mount(attributes: string, width = 800): Promise<SplitPanelElement> {
  document.body.innerHTML = `
    <div style="width: ${width}px; font-size: 16px">
      <sized-split-panel style="height: 300px" ${attributes}>
        <div id="start" slot="start" style="height: 900px">Start</div>
        <div id="end" slot="end">End</div>
      </sized-split-panel>
    </div>`;

  const panel = document.querySelector('sized-split-panel') as SplitPanelElement;

  await resized();

  return panel;
}

// The observer of the element's size runs with a frame.
const resized = () => new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve)));

const find = (panel: SplitPanelElement, selector: string) => panel.shadowRoot!.querySelector<HTMLElement>(selector)!;
const pane = (panel: SplitPanelElement, name: string) => find(panel, `.pane[data-pane="${name}"]`);
const widthOf = (element: Element) => Math.round(element.getBoundingClientRect().width);

function pointer(type: string, target: Element, x: number, y = 100): void {
  target.dispatchEvent(
    new PointerEvent(type, { pointerId: 1, button: 0, clientX: x, clientY: y, bubbles: true, isPrimary: true }),
  );
}

// A drag of the divider to a place in the window.
function drag(panel: SplitPanelElement, to: number): void {
  const divider = find(panel, '.divider');
  const from = divider.getBoundingClientRect().left;

  pointer('pointerdown', divider, from);
  pointer('pointermove', divider, to);
  pointer('pointerup', divider, to);
}

describe('SplitPanelElement in the browser', () => {
  it('gives the primary pane its size and the other the rest; each pane scrolls on its own', async () => {
    const panel = await mount('position="240px"');

    expect(widthOf(pane(panel, 'start'))).toBe(240);
    expect(widthOf(pane(panel, 'end'))).toBe(800 - 240 - 1);
    expect(panel.getBoundingClientRect().height).toBe(300);
    expect(pane(panel, 'start').scrollHeight).toBe(900);
  });

  it('a drag moves the divider, in the position\'s unit, with `input` while and `change` after', async () => {
    const panel = await mount('position="15em"');
    const events: string[] = [];

    panel.addEventListener('input', () => events.push('input'));
    panel.addEventListener('change', () => events.push('change'));

    const left = panel.getBoundingClientRect().left;

    drag(panel, left + 320);

    expect(panel.position).toBe('20em');
    expect(widthOf(pane(panel, 'start'))).toBe(320);
    expect(events).toEqual(['input', 'change']);
  });

  it('keeps the primary pane within its limits, and the position is the size that shows', async () => {
    const panel = await mount('position="200px" min="150px" max="50%"');
    const left = panel.getBoundingClientRect().left;

    drag(panel, left + 20);

    expect(panel.position).toBe('150px');

    drag(panel, left + 700);

    expect(panel.position).toBe('400px');
    expect(widthOf(pane(panel, 'start'))).toBe(400);
  });

  it('the end pane as the primary one keeps its size when the element gets wider', async () => {
    const panel = await mount('position="200px" primary="end"');

    panel.parentElement!.style.width = '1000px';
    await resized();

    expect(widthOf(pane(panel, 'end'))).toBe(200);
    expect(widthOf(pane(panel, 'start'))).toBe(1000 - 200 - 1);

    // The divider follows the pointer, grabbed at its start edge: the end pane is what is beyond the divider.
    drag(panel, panel.getBoundingClientRect().left + 700);

    expect(widthOf(pane(panel, 'end'))).toBe(1000 - 700 - 1);
  });

  it('the keys move the divider: the arrows by 1em, with Shift by 5em, Home and End to the limits', async () => {
    const panel = await mount('position="200px" min="100px" max="600px"');
    const change = vi.fn();

    panel.addEventListener('change', change);
    find(panel, '.divider').focus();

    await userEvent.keyboard('{ArrowRight}');

    expect(panel.position).toBe('216px');

    await userEvent.keyboard('{Shift>}{ArrowLeft}{/Shift}');

    expect(panel.position).toBe('136px');

    await userEvent.keyboard('{End}');

    expect(panel.position).toBe('600px');

    await userEvent.keyboard('{Home}');

    expect(panel.position).toBe('100px');
    expect(change).toHaveBeenCalledTimes(4);
  });

  it('a double click puts the divider back where the app put it', async () => {
    const panel = await mount('position="200px"');

    drag(panel, panel.getBoundingClientRect().left + 400);

    expect(panel.position).toBe('400px');

    find(panel, '.divider').dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));

    expect(panel.position).toBe('200px');

    // A position of the app's is the new one to go back to.
    panel.position = '300px';
    drag(panel, panel.getBoundingClientRect().left + 500);
    find(panel, '.divider').dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));

    expect(panel.position).toBe('300px');
  });

  it('a disabled divider does not move', async () => {
    const panel = await mount('position="200px" disabled');

    drag(panel, panel.getBoundingClientRect().left + 400);

    expect(panel.position).toBe('200px');
  });

  it('one above the other: the position is a height, the arrows up and down move the divider', async () => {
    const panel = await mount('position="100px" orientation="vertical"');

    expect(Math.round(pane(panel, 'start').getBoundingClientRect().height)).toBe(100);
    expect(widthOf(pane(panel, 'start'))).toBe(800);

    find(panel, '.divider').focus();
    await userEvent.keyboard('{ArrowDown}');

    expect(panel.position).toBe('116px');
  });

  it('smaller than `singleBelow`, only the shown pane shows, without a divider; `toggle` tells', async () => {
    const panel = await mount('position="200px" single-below="40em"', 800);
    const toggle = vi.fn();

    panel.addEventListener('toggle', toggle);

    expect(panel.single).toBe(false);

    panel.parentElement!.style.width = '500px';
    await resized();

    expect(panel.single).toBe(true);
    expect(toggle).toHaveBeenCalledTimes(1);
    expect(panel.shadowRoot!.querySelector('.divider')).toBeNull();
    expect(panel.querySelector('#start')!.checkVisibility()).toBe(false);
    expect(widthOf(pane(panel, 'end'))).toBe(500);

    panel.shown = 'start';

    // Reading the shadow root runs the pending render.
    expect(pane(panel, 'start').hidden).toBe(false);
    expect(panel.querySelector('#start')!.checkVisibility()).toBe(true);
    expect(panel.querySelector('#end')!.checkVisibility()).toBe(false);

    panel.parentElement!.style.width = '800px';
    await resized();

    expect(panel.single).toBe(false);
    expect(toggle).toHaveBeenCalledTimes(2);
    expect(widthOf(pane(panel, 'start'))).toBe(200);
  });

  it('tells assistive tech the primary pane\'s share', async () => {
    const panel = await mount('position="25%"');

    await resized();

    expect(find(panel, '.divider').getAttribute('aria-valuenow')).toBe('25');
  });
});

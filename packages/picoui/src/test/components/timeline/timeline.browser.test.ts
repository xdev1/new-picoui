import { afterEach, describe, expect, it } from 'vitest';

import { TimelineElement, TimelineItemElement } from '../../../main/index.js';

customElements.define('browser-timeline', class extends TimelineElement {});
customElements.define('browser-timeline-item', class extends TimelineItemElement {});

afterEach(() => {
  document.body.replaceChildren();
});

function mount(items: string): TimelineItemElement[] {
  document.body.innerHTML = `<div style="width: 320px"><browser-timeline>${items}</browser-timeline></div>`;

  // Reading the timeline's shadow root runs its first render: its slot shows the items.
  expect(document.querySelector('browser-timeline')!.shadowRoot!.querySelector('slot')).not.toBeNull();

  return [...document.querySelectorAll<TimelineItemElement>('browser-timeline-item')];
}

const rectOf = (item: Element, part: string) =>
  item.shadowRoot!.querySelector(`[part="${part}"]`)!.getBoundingClientRect();

const middleOf = (rect: DOMRect) => rect.left + rect.width / 2;

const middleYOf = (rect: DOMRect) => rect.top + rect.height / 2;

describe('the timeline in the browser', () => {
  it('draws a line from each marker to the next, none after the last', () => {
    const [first, second] = mount(`
      <browser-timeline-item heading="Created" time="Monday">By Ada.</browser-timeline-item>
      <browser-timeline-item heading="Paid" time="Tuesday">By card.</browser-timeline-item>
    `) as [TimelineItemElement, TimelineItemElement];
    const line = rectOf(first, 'connector');

    expect(line.width).toBe(2);
    expect(line.top).toBeGreaterThan(rectOf(first, 'marker').bottom);
    expect(rectOf(second, 'marker').top - line.bottom).toBeLessThan(12);
    expect(middleOf(line)).toBeCloseTo(middleOf(rectOf(first, 'marker')));
    expect(rectOf(second, 'connector').height).toBe(0);
    expect(second.getBoundingClientRect().bottom).toBeCloseTo(rectOf(second, 'body').bottom);
  });

  it('has a dot in the middle of its heading\'s line, the time at the line\'s end', () => {
    const [item] = mount('<browser-timeline-item heading="Created" time="Monday"></browser-timeline-item>') as [
      TimelineItemElement,
    ];

    expect(rectOf(item, 'marker')).toMatchObject({ width: 10, height: 10 });
    expect(middleYOf(rectOf(item, 'marker'))).toBeCloseTo(middleYOf(rectOf(item, 'heading')), 0);
    expect(rectOf(item, 'time').right).toBeCloseTo(item.getBoundingClientRect().right);
  });

  it('keeps dots and icons on one line, an icon\'s marker in the middle of its heading', () => {
    const [first, second] = mount(`
      <browser-timeline-item heading="Created"></browser-timeline-item>
      <browser-timeline-item heading="Paid" tone="success"><svg slot="icon" viewBox="0 0 24 24"></svg></browser-timeline-item>
    `) as [TimelineItemElement, TimelineItemElement];

    expect(rectOf(second, 'marker')).toMatchObject({ width: 28, height: 28 });
    expect(second.querySelector('svg')!.getBoundingClientRect()).toMatchObject({ width: 16, height: 16 });
    expect(middleOf(rectOf(first, 'marker'))).toBeCloseTo(middleOf(rectOf(second, 'marker')));
    expect(middleYOf(rectOf(second, 'marker'))).toBeCloseTo(middleYOf(rectOf(second, 'heading')), 0);
    expect(rectOf(first, 'heading').left).toBeCloseTo(rectOf(second, 'heading').left);
  });

  it('colors the marker by the tone', () => {
    const [neutral, danger] = mount(`
      <browser-timeline-item heading="Created"></browser-timeline-item>
      <browser-timeline-item heading="Failed" tone="danger"></browser-timeline-item>
    `) as [TimelineItemElement, TimelineItemElement];
    const colorOf = (item: Element) =>
      getComputedStyle(item.shadowRoot!.querySelector('[part="marker"]')!).backgroundColor;

    expect(colorOf(danger)).not.toBe(colorOf(neutral));
  });
});

import { describe, expect, it } from 'vitest';

import { DescriptionListElement, DescriptionListItemElement } from '../../../main/index.js';

customElements.define('browser-description-list', class extends DescriptionListElement {});
customElements.define('browser-description-list-item', class extends DescriptionListItemElement {});

const frames = (count = 2) =>
  new Promise<void>((resolve) => {
    const step = (left: number) => (left === 0 ? resolve() : requestAnimationFrame(() => step(left - 1)));

    step(count);
  });

async function mount(width: number): Promise<DOMRect[][]> {
  document.body.innerHTML = `
    <div style="width: ${width}px">
      <browser-description-list>
        <browser-description-list-item label="Status">Planned</browser-description-list-item>
        <browser-description-list-item label="Chairperson">Ada Lovelace</browser-description-list-item>
      </browser-description-list>
    </div>
  `;

  const items = [...document.querySelectorAll<DescriptionListItemElement>('browser-description-list-item')];

  // Reading the shadow root runs the first render.
  const rects = () =>
    items.map((item) =>
      ['label', 'value'].map((part) => item.shadowRoot!.querySelector(`[part="${part}"]`)!.getBoundingClientRect())
    );

  rects();
  await frames();

  return rects();
}

describe('DescriptionListElement in the browser', () => {
  it('has its labels at the end of a column as wide as the longest, the values beside them', async () => {
    const [[shortLabel, firstValue], [longLabel, secondValue]] = await mount(480) as [DOMRect[], DOMRect[]];

    expect(shortLabel!.right).toBeCloseTo(longLabel!.right, 1);
    expect(shortLabel!.left).toBeGreaterThan(longLabel!.left);
    expect(firstValue!.left).toBe(secondValue!.left);
    expect(firstValue!.left).toBeGreaterThanOrEqual(longLabel!.right + 20);
    expect(Math.abs(firstValue!.bottom - shortLabel!.bottom)).toBeLessThan(2);
    expect(secondValue!.top).toBeGreaterThan(firstValue!.bottom);
  });

  it('has each label above its value in a narrow list', async () => {
    const [[label, value], [nextLabel]] = await mount(200) as [DOMRect[], DOMRect[]];

    expect(value!.left).toBe(label!.left);
    expect(nextLabel!.left).toBe(label!.left);
    expect(value!.top).toBeGreaterThanOrEqual(label!.bottom - 1);
    expect(nextLabel!.top).toBeGreaterThan(value!.bottom);
  });
});

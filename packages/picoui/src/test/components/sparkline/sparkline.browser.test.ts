import { afterEach, describe, expect, it } from 'vitest';

import { SparklineElement } from '../../../main/index.js';

customElements.define('sized-sparkline', class extends SparklineElement {});

afterEach(() => {
  document.body.replaceChildren();
});

function mount(html: string): SparklineElement {
  document.body.innerHTML = `<p style="font-size: 20px">Revenue ${html}</p>`;

  return document.body.querySelector('sized-sparkline') as SparklineElement;
}

const partOf = (sparkline: SparklineElement, part: string) =>
  sparkline.shadowRoot!.querySelector<SVGElement>(`[part="${part}"]`)!;

describe('SparklineElement in the browser', () => {
  it('is as high as the text around it and four times as wide, or as the app says', () => {
    const sparkline = mount('<sized-sparkline values="1 3 2"></sized-sparkline>');

    expect(sparkline.getBoundingClientRect()).toMatchObject({ width: 80, height: 20 });

    sparkline.style.cssText = 'width: 200px; height: 50px';

    expect(partOf(sparkline, 'sparkline').getBoundingClientRect()).toMatchObject({ width: 200, height: 50 });
  });

  it('keeps its line inside its box, whatever its size', () => {
    const sparkline = mount('<sized-sparkline values="0 10 0" style="width: 200px; height: 50px"></sized-sparkline>');
    const box = sparkline.getBoundingClientRect();
    const line = partOf(sparkline, 'line').getBoundingClientRect();

    expect(getComputedStyle(partOf(sparkline, 'line')).strokeWidth).toBe('1.5px');
    expect(line.top).toBeGreaterThanOrEqual(box.top);
    expect(line.bottom).toBeLessThanOrEqual(box.bottom);
    expect(line.width).toBeCloseTo(198);
  });

  it('has the color of its tone, the area below the line too', () => {
    const sparkline = mount('<sized-sparkline values="1 3 2" appearance="filled" tone="danger"></sized-sparkline>');
    const danger = getComputedStyle(partOf(sparkline, 'line')).stroke;

    expect(getComputedStyle(partOf(sparkline, 'fill')).fill).toBe(danger);

    sparkline.tone = 'info';
    expect(getComputedStyle(partOf(sparkline, 'line')).stroke).not.toBe(danger);
  });

  it('fills the area with its gradient', () => {
    const sparkline = mount('<sized-sparkline values="1 3 2" appearance="gradient"></sized-sparkline>');

    expect(getComputedStyle(partOf(sparkline, 'fill')).fill).toContain('#fade');
    expect(sparkline.shadowRoot!.querySelector('#fade')).not.toBeNull();
  });
});

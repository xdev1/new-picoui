import { afterEach, describe, expect, it } from 'vitest';

import { MeterElement } from '../../../main/index.js';

customElements.define('sized-meter', class extends MeterElement {});

afterEach(() => {
  document.body.replaceChildren();
});

function mount(html: string): MeterElement {
  document.body.innerHTML = `<div style="width: 200px">${html}</div>`;

  return document.body.querySelector('sized-meter') as MeterElement;
}

const partOf = (meter: MeterElement, part: string) => meter.shadowRoot!.querySelector<HTMLElement>(`[part="${part}"]`)!;

const colorOf = (meter: MeterElement) => getComputedStyle(partOf(meter, 'fill')).backgroundColor;

describe('MeterElement in the browser', () => {
  it('is as wide as its container, the filled part its share', () => {
    const meter = mount('<sized-meter value="30" max="120"></sized-meter>');

    expect(partOf(meter, 'track').getBoundingClientRect()).toMatchObject({ width: 200, height: 8 });
    expect(partOf(meter, 'fill').getBoundingClientRect().width).toBe(50);
  });

  it('cuts a long label, never the value\'s text', () => {
    const meter = mount(
      '<sized-meter label="A very long label of a very long project" value-text="118 of 160 h"></sized-meter>',
    );
    const label = partOf(meter, 'label');

    expect(label.scrollWidth).toBeGreaterThan(label.clientWidth);
    expect(partOf(meter, 'value').getBoundingClientRect().right).toBeCloseTo(200 + meter.getBoundingClientRect().left);
  });

  it('has the color of its tone, or its own; an invalid one is none', () => {
    const meter = mount('<sized-meter value="50" tone="danger"></sized-meter>');
    const danger = colorOf(meter);

    meter.color = 'rgb(0, 184, 148)';
    expect(colorOf(meter)).toBe('rgb(0, 184, 148)');

    meter.setAttribute('color', 'red; width: 1px');
    expect([meter.color, colorOf(meter)]).toEqual(['', danger]);
    expect(() => Reflect.set(meter, 'color', 'no color')).toThrow(RangeError);

    meter.tone = 'info';
    expect(colorOf(meter)).not.toBe(danger);
  });
});

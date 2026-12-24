import { afterEach, describe, expect, it, vi } from 'vitest';

import { MeterElement } from '../../../main/index.js';

customElements.define('plain-meter', class extends MeterElement {});

afterEach(() => {
  document.body.replaceChildren();
  vi.restoreAllMocks();
});

// An element with its internals, which only it has.
function mount(html: string): { meter: MeterElement; internals: ElementInternals } {
  const attach = vi.spyOn(HTMLElement.prototype, 'attachInternals');

  document.body.innerHTML = html;

  return {
    meter: document.body.firstElementChild as MeterElement,
    internals: attach.mock.results.at(-1)!.value as ElementInternals,
  };
}

const partOf = (meter: MeterElement, part: string) => meter.shadowRoot!.querySelector<HTMLElement>(`[part="${part}"]`);

describe('MeterElement', () => {
  it('fills its bar by the value and the maximum, at most the whole', () => {
    const { meter } = mount('<plain-meter value="40" max="160"></plain-meter>');

    expect(partOf(meter, 'fill')!.style.width).toBe('25%');

    meter.value = 200;

    expect(partOf(meter, 'fill')!.style.width).toBe('100%');
    expect([meter.value, meter.getAttribute('value')]).toEqual([200, '200']);
  });

  it('shows the label and the value\'s text only when given', () => {
    const { meter } = mount('<plain-meter value="40"></plain-meter>');

    expect([partOf(meter, 'label'), partOf(meter, 'value')]).toEqual([null, null]);

    meter.label = 'Budget';
    meter.valueText = '40 of 100 h';

    expect(partOf(meter, 'label')!.textContent).toBe('Budget');
    expect(partOf(meter, 'value')!.textContent).toBe('40 of 100 h');
    expect(meter.getAttribute('value-text')).toBe('40 of 100 h');
  });

  it('is a meter for assistive tech, read by its text, else as a percentage', () => {
    const { meter, internals } = mount('<plain-meter label="Budget" value="23" max="20"></plain-meter>');

    expect(partOf(meter, 'fill')).not.toBeNull();
    expect([internals.role, internals.ariaLabel]).toEqual(['meter', 'Budget']);
    expect([internals.ariaValueMin, internals.ariaValueMax, internals.ariaValueNow]).toEqual(['0', '20', '20']);
    expect(internals.ariaValueText).toBe('115%');

    meter.valueText = '23 of 20 h';
    expect(partOf(meter, 'value')).not.toBeNull();
    expect(internals.ariaValueText).toBe('23 of 20 h');
  });

  it('has the default for an invalid attribute, and throws for an invalid property', () => {
    const { meter } = mount('<plain-meter value="-1" max="0" tone="pink"></plain-meter>');

    expect([meter.value, meter.max, meter.tone]).toEqual([0, 100, 'info']);

    for (const [name, value] of [['value', -1], ['value', Infinity], ['max', 0], ['max', NaN], ['tone', 'pink']]) {
      expect(() => Reflect.set(meter, name as string, value)).toThrow(RangeError);
    }
  });
});

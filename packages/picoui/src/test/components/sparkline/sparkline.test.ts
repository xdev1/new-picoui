import { afterEach, describe, expect, it, vi } from 'vitest';

import { SparklineElement } from '../../../main/index.js';

customElements.define('plain-sparkline', class extends SparklineElement {});

afterEach(() => {
  document.body.replaceChildren();
  vi.restoreAllMocks();
});

// An element with its internals, which only it has.
function mount(html: string): { sparkline: SparklineElement; internals: ElementInternals } {
  const attach = vi.spyOn(HTMLElement.prototype, 'attachInternals');

  document.body.innerHTML = html;

  return {
    sparkline: document.body.firstElementChild as SparklineElement,
    internals: attach.mock.results.at(-1)!.value as ElementInternals,
  };
}

const partOf = (sparkline: SparklineElement, part: string) =>
  sparkline.shadowRoot!.querySelector<SVGElement>(`[part="${part}"]`);

describe('SparklineElement', () => {
  it('draws the values of its attribute, and those of its property in place of them', () => {
    const { sparkline } = mount('<plain-sparkline values="0 10, 5"></plain-sparkline>');

    expect(partOf(sparkline, 'line')!.getAttribute('d')).toBe('M0 100L50 0L100 50');
    expect(sparkline.values).toEqual([]);

    sparkline.setAttribute('values', '0 10');
    expect(partOf(sparkline, 'line')!.getAttribute('d')).toBe('M0 100L100 0');

    sparkline.values = [10, 0];

    expect(partOf(sparkline, 'line')!.getAttribute('d')).toBe('M0 0L100 100');
    expect(sparkline.getAttribute('values')).toBe('0 10');
  });

  it('draws nothing without values', () => {
    const { sparkline } = mount('<plain-sparkline></plain-sparkline>');

    expect(partOf(sparkline, 'sparkline')!.namespaceURI).toBe('http://www.w3.org/2000/svg');
    expect([partOf(sparkline, 'line'), partOf(sparkline, 'fill')]).toEqual([null, null]);
  });

  it('has an area below its line only when filled or with a gradient', () => {
    const { sparkline } = mount('<plain-sparkline values="1 2"></plain-sparkline>');

    expect(partOf(sparkline, 'fill')).toBeNull();

    sparkline.appearance = 'filled';

    expect(partOf(sparkline, 'fill')!.getAttribute('d')).toBe('M0 100L100 0V100H0Z');
    expect(sparkline.shadowRoot!.querySelector('linearGradient')).toBeNull();

    sparkline.appearance = 'gradient';

    expect(partOf(sparkline, 'fill')!.dataset.appearance).toBe('gradient');
    expect(sparkline.shadowRoot!.querySelector('linearGradient')).not.toBeNull();
    expect(sparkline.getAttribute('appearance')).toBe('gradient');
  });

  it('draws the line by its curve', () => {
    const { sparkline } = mount('<plain-sparkline values="0 10 5" curve="step"></plain-sparkline>');

    expect(partOf(sparkline, 'line')!.getAttribute('d')).toBe('M0 100H50V0H100V50');

    sparkline.curve = 'smooth';
    expect(partOf(sparkline, 'line')!.getAttribute('d')).toContain('C');
  });

  it('is an image named by its label for assistive tech, hidden without one', () => {
    const { sparkline, internals } = mount('<plain-sparkline values="1 2"></plain-sparkline>');

    expect(partOf(sparkline, 'line')).not.toBeNull();
    expect([internals.role, internals.ariaLabel, internals.ariaHidden]).toEqual([null, null, 'true']);

    sparkline.label = 'Revenue, rising';

    expect(partOf(sparkline, 'line')).not.toBeNull();
    expect([internals.role, internals.ariaLabel, internals.ariaHidden]).toEqual(['img', 'Revenue, rising', null]);
  });

  it('takes an invalid attribute as the default, and throws for an invalid property', () => {
    const { sparkline } = mount('<plain-sparkline appearance="bars" curve="wild" tone="pink"></plain-sparkline>');

    expect([sparkline.appearance, sparkline.curve, sparkline.tone]).toEqual(['line', 'linear', 'info']);

    expect(() => (sparkline.appearance = 'bars' as never)).toThrow(RangeError);
    expect(() => (sparkline.curve = 'wild' as never)).toThrow(RangeError);
    expect(() => (sparkline.tone = 'pink' as never)).toThrow(RangeError);
    expect(() => (sparkline.values = [1, Number.NaN])).toThrow(RangeError);
    expect(() => (sparkline.values = ['1'] as never)).toThrow(RangeError);
  });
});

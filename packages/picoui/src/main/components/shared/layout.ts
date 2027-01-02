import type { LayoutAlign, LayoutGap } from '../../api/common/layout.js';
import type { PropDefinitions } from './component.js';
import { constant } from './utils.js';

export { alignCss, alignProp, cssLength, gapCss, gapProp, LengthStyle, lengthInUnitOf };

const gaps = ['none', 'extra-small', 'small', 'medium', 'large'] as const satisfies readonly LayoutGap[];

const aligns = ['start', 'center', 'end', 'stretch', 'baseline'] as const satisfies readonly LayoutAlign[];

/** The gap of a layout element: a step of the scale, never a free value. */
const gapProp: PropDefinitions<{ gap: LayoutGap }>['gap'] = constant({
  type: String,
  default: 'medium' as LayoutGap,
  check: (value) => (gaps as readonly string[]).includes(value),
  attr: { reflected: true },
});

/** How a layout element aligns its children across its direction; each element has its own default. */
function alignProp(start: LayoutAlign): PropDefinitions<{ align: LayoutAlign }>['align'] {
  return constant({
    type: String,
    default: start,
    check: (value) => (aligns as readonly string[]).includes(value),
    attr: { reflected: true },
  });
}

// The steps of the gap, in `em` of the text around it: a layout element leaves its content's font alone (no font size
// of its own), so its gaps follow the text they separate.
const gapCss = /* css */ `
  :host {
    gap: 1em;
  }

  :host([gap='none']) {
    gap: 0;
  }

  :host([gap='extra-small']) {
    gap: 0.25em;
  }

  :host([gap='small']) {
    gap: 0.5em;
  }

  :host([gap='large']) {
    gap: 2em;
  }
`;

/** The rules of `align` (without the attribute: the element's own default). */
function alignCss(align: LayoutAlign): string {
  const rule = (value: string) => (value === 'start' || value === 'end' ? `flex-${value}` : value);

  return /* css */ `
    :host {
      align-items: ${rule(align)};
    }

    ${aligns.map((each) => `:host([align='${each}']) { align-items: ${rule(each)}; }`).join('\n')}
  `;
}

/**
 * Whether a text is a CSS length that may go into a rule (`15em`, `30%`, `min(20em, 100%)`): no braces or
 * semicolons, and one the browser takes as a width.
 */
function cssLength(value: string): boolean {
  if (!/^[\w\s.%(),+*/-]+$/.test(value)) {
    return false;
  }

  return typeof CSS === 'undefined' || typeof CSS.supports !== 'function' || CSS.supports('width', value);
}

/**
 * The rules of an element that depend on its values only known at run time (a width the app gives): a `<style>` in
 * its shadow root, written again only when they change. No custom property, and nothing on the app's elements.
 */
class LengthStyle {
  readonly element: HTMLStyleElement = document.createElement('style');

  write(css: string): void {
    if (this.element.textContent !== css) {
      this.element.textContent = css;
    }
  }
}

// A size in the unit of a length the app gave (`15em`: `em`), so a drag keeps the app's unit; any other length
// (`calc(…)`) becomes pixels.
function lengthInUnitOf(length: string, pixels: number, em: number, whole: number): string {
  const unit = /^[\d.]+(px|em|rem|%)$/.exec(length.trim())?.[1] ?? 'px';
  const rounded = (value: number, digits: number) => String(Number(value.toFixed(digits)));

  switch (unit) {
    case 'em':
      return `${rounded(pixels / em, 3)}em`;
    case 'rem':
      return `${
        rounded(pixels / (Number.parseFloat(getComputedStyle(document.documentElement).fontSize) || 16), 3)
      }rem`;
    case '%':
      return whole > 0 ? `${rounded((pixels / whole) * 100, 2)}%` : length;
    default:
      return `${rounded(pixels, 0)}px`;
  }
}

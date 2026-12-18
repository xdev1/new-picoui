import type { LayoutAlign, LayoutGap } from '../../api/base.js';
import type { PropDefinitions } from './component.js';
import { constant } from './utils.js';

export { alignCss, alignProp, cssLength, gapCss, gapProp, LengthStyle };

const gaps = constant(['none', 'small', 'medium', 'large'] as const satisfies readonly LayoutGap[]);

const aligns = constant(['start', 'center', 'end', 'stretch', 'baseline'] as const satisfies readonly LayoutAlign[]);

/** The gap of a layout element: a step of the scale, never a free value. */
const gapProp: PropDefinitions<{ gap: LayoutGap }>['gap'] = constant({
  type: String,
  default: 'medium' as LayoutGap,
  check: (value) => (gaps as readonly string[]).includes(value),
  attr: { reflected: true },
  description: 'The space between its children: `none`, `small` (0.5em), `medium` (1em) or `large` (2em).',
});

/** How a layout element aligns its children across its direction; each element has its own default. */
function alignProp(start: LayoutAlign): PropDefinitions<{ align: LayoutAlign }>['align'] {
  return constant({
    type: String,
    default: start,
    check: (value) => (aligns as readonly string[]).includes(value),
    attr: { reflected: true },
    description:
      `Where its children are across its direction: \`start\`, \`center\`, \`end\`, \`stretch\` or \`baseline\`; \`${start}\` by default.`,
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

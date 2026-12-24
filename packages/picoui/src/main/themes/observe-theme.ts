import type { Theme } from '../api/common/theme.js';
import { requestUiConfig } from '../components/shared/ui-context.js';
import { defaultTheme } from './default.js';

export { observeTheme, resolveColor };

// The CSS property whose computed value is the real value of a theme's key, by the key's end. A key without one (a
// choice between layouts) is its own value.
const cssProperties = [
  ['Color', 'color'],
  ['FontSize', 'font-size'],
  ['fontSize', 'font-size'],
  ['fontFamily', 'font-family'],
  ['FontWeight', 'font-weight'],
  ['BorderRadius', 'border-top-left-radius'],
  ['borderRadius', 'border-top-left-radius'],
  ['BoxShadow', 'box-shadow'],
  ['focusRingOffset', 'outline-offset'],
] as const;

/**
 * The theme an element is in, with real values: what CSS says there now, for something that cannot
 * read CSS, e.g. a canvas or another library. The colors are `rgb(…)`, the sizes `px`; no `var(…)`,
 * no `light-dark(…)`.
 *
 * `listener` is called at once (for an element that is not shown at its place yet, e.g. one that waits
 * for its slot: as soon as it is), and again whenever a value changed: another theme of the nearest
 * provider, another color scheme, a custom property set by an attribute (`class`, `style`, `data-…`)
 * of an element around it. Returns the function that ends it.
 *
 * The element is in the document, and may have children (the values are read from an empty one
 * that is there only meanwhile).
 */
function observeTheme(element: Element, listener: (theme: Theme) => void): () => void {
  let theme: Theme = defaultTheme;
  let told: Theme | undefined;

  const check = () => {
    if (!hasStyle(element)) {
      boxes.observe(element);

      return;
    }

    boxes.disconnect();

    const resolved = resolveTheme(element, theme);

    // The elements around it may be others by now.
    attributes.disconnect();
    ancestorsOf(element).forEach((each) => attributes.observe(each, { attributes: true }));

    if (told === undefined || !isSame(told, resolved)) {
      told = resolved;
      listener(resolved);
    }
  };

  const attributes = new MutationObserver(check);
  const boxes = new ResizeObserver(check);
  const scheme = matchMedia('(prefers-color-scheme: dark)');

  const endRequest = requestUiConfig(element, (config) => {
    theme = config.theme ?? defaultTheme;
    check();
  });

  scheme.addEventListener('change', check);

  return () => {
    endRequest();
    attributes.disconnect();
    boxes.disconnect();
    scheme.removeEventListener('change', check);
  };
}

/**
 * The real color of a CSS color at an element, as `rgb(…)`: `light-dark(…)` by the element's color
 * scheme, `var(…)` with its custom properties. A text that is no color is given back as it is.
 */
function resolveColor(element: Element, color: string): string {
  return withProbe(element, (probe) => realValueOf(probe, 'color', color));
}

// None outside the document, and for a child of a host whose shadow root has no slot for it (yet).
function hasStyle(element: Element): boolean {
  return getComputedStyle(element).display !== '';
}

function resolveTheme(element: Element, theme: Theme): Theme {
  return withProbe(element, (probe) =>
    Object.fromEntries(
      Object.entries(theme).map(([key, value]) => {
        const property = cssProperties.find(([end]) => key.endsWith(end))?.[1];

        return [key, property === undefined ? value : realValueOf(probe, property, value)];
      }),
    ) as Theme);
}

// Calls `read` with an empty element inside `element` (in its shadow root, where it has one: else it has no style).
function withProbe<T>(element: Element, read: (probe: HTMLElement) => T): T {
  const probe = document.createElement('span');

  // The page may animate every element: a value on its way would be read.
  probe.style.transition = 'none';
  probe.style.forcedColorAdjust = 'none';
  (element.shadowRoot ?? element).append(probe);

  try {
    return read(probe);
  } finally {
    probe.remove();
  }
}

function realValueOf(probe: HTMLElement, property: string, value: string): string {
  // A mix with itself is the same color, computed as its parts in sRGB whatever it was written in.
  probe.style.setProperty(property, property === 'color' ? `color-mix(in srgb, ${value}, ${value})` : value);

  // Neither a value of this property, nor one with a `var(…)`, which only the computed value tells.
  if (probe.style.getPropertyValue(property) === '') {
    return value;
  }

  const real = getComputedStyle(probe).getPropertyValue(property);

  probe.style.removeProperty(property);

  return (property === 'color' ? rgbOf(real) : real) || value;
}

// `color(srgb 0.1 0.2 0.3 / 0.5)` as `rgb(26, 51, 77, 0.5)`, which every library reads.
function rgbOf(color: string): string {
  const [red, green, blue, alpha = '1'] = /^color\(srgb (.*)\)$/.exec(color)?.[1]?.split(/[ /]+/) ?? [];

  if (red === undefined || green === undefined || blue === undefined) {
    return color;
  }

  const [r, g, b] = [red, green, blue].map((part) => Math.round(Math.min(1, Math.max(0, Number(part) || 0)) * 255));

  return Number(alpha) === 1 ? `rgb(${r}, ${g}, ${b})` : `rgba(${r}, ${g}, ${b}, ${Number(alpha)})`;
}

// The element and those its style may come from: around it as it is shown (a slot's place), across shadow roots.
function ancestorsOf(element: Element): readonly Element[] {
  const ancestors: Element[] = [];

  for (
    let node: Node | null = element;
    node !== null;
    node = (node as Partial<Element>).assignedSlot ?? node.parentNode ?? (node as Partial<ShadowRoot>).host ?? null
  ) {
    if (node instanceof Element) {
      ancestors.push(node);
    }
  }

  return ancestors;
}

function isSame(one: Theme, other: Theme): boolean {
  return (Object.keys(one) as (keyof Theme)[]).every((key) => one[key] === other[key]);
}

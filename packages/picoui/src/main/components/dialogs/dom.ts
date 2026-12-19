// -------------------------------------------------------------------
// Tiny DOM helpers of the dialogs.
// -------------------------------------------------------------------

// A child may be an array of children, which appendChildren flattens.
export { appendChildren, deepActiveElement, doubleRaf, h, parseSvg };

// Build an element. Props: `class` sets className; `on*` function props add listeners
// (onClick -> "click"); `true` sets a boolean attribute; other values set attributes.
// Children: Nodes are appended, strings/numbers become text nodes, arrays are flattened,
// null/false/undefined are skipped. No parsing, so nothing here is an injection surface.
type DomAttrs = Record<string, unknown>;

type DomChild = Node | string | number | boolean | null | undefined | DomChild[];

function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  props?: DomAttrs | null,
  ...children: DomChild[]
): HTMLElementTagNameMap[K];
// One of the package's elements under its internal tag.
function h<E extends HTMLElement>(tag: string, props?: DomAttrs | null, ...children: DomChild[]): E;
function h(tag: string, props?: DomAttrs | null, ...children: DomChild[]): HTMLElement {
  const el = document.createElement(tag);
  if (props) {
    for (const key in props) {
      const value = props[key];
      if (value == null || value === false) continue;
      if (key === 'class') {
        el.className = String(value);
      } else if (key.startsWith('on') && typeof value === 'function') {
        // Narrow to HTMLElement (stable addEventListener signature); el's precise union
        // type can otherwise break here when global HTMLElementTagNameMap augmentations
        // (e.g. component libraries in the explorer) add elements with custom event maps.
        (el as HTMLElement).addEventListener(
          key.slice(2).toLowerCase(),
          value as EventListener,
        );
      } else if (value === true) {
        el.setAttribute(key, '');
      } else {
        el.setAttribute(key, String(value));
      }
    }
  }
  appendChildren(el, children);
  return el;
}

function appendChildren(parent: Node, children: DomChild[]): void {
  for (const child of children) {
    if (child == null || child === false || child === true) continue;
    if (Array.isArray(child)) {
      appendChildren(parent, child);
    } else if (child instanceof Node) {
      parent.appendChild(child);
    } else {
      parent.appendChild(document.createTextNode(String(child)));
    }
  }
}

// Parse a static SVG markup string into a fresh element (safe: it's our own markup, and
// a fresh node is produced each call so the same icon can appear in multiple places).
function parseSvg(markup: string): SVGElement {
  const tpl = document.createElement('template');
  tpl.innerHTML = markup.trim();
  return tpl.content.firstElementChild as SVGElement;
}

function doubleRaf(fn: () => void): void {
  requestAnimationFrame(() => requestAnimationFrame(fn));
}

// The deep active element, piercing open shadow roots (a focused light-DOM form field
// inside a web component reports the host as document.activeElement, so walk inward).
function deepActiveElement(): HTMLElement | null {
  let el = document.activeElement as HTMLElement | null;
  while (el?.shadowRoot?.activeElement) {
    el = el.shadowRoot.activeElement as HTMLElement;
  }
  return el;
}

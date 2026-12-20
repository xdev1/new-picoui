// A small virtual DOM, based on the article of Jason Yu (many thanks):
// https://dev.to/ycmjason/building-a-simple-virtual-dom-from-scratch-3d05
// Children are matched by their `key` prop where they have one (a moved child keeps its DOM node, an input its focus),
// else by their position. `renderToString` gives the same tree as HTML, without a DOM (server-side rendering).
//
// A copy of the package `vdom` (internal, so this package has no dependency), with what JSX and custom elements need
// on top: components (`h` calls a function with its props and children), `Fragment`, the types of JSX (`h.JSX`), and
// props that are objects or numbers, set as properties as they are (a custom element's `options`, `items`).
//
// A file with JSX names the factory itself, in its first lines, so it compiles the same in any project, whatever its
// JSX setting:
//   /** @jsxRuntime classic */
//   /** @jsx h */
//   /** @jsxFrag Fragment */

import { constant } from '../utils.js';
import type { VChildren, VComponent, VElement, VNode, VProps } from './types.js';

export { Fragment, h, hydrate, render, renderToString };

const SVG_NAMESPACE = 'http://www.w3.org/2000/svg';

// The elements of HTML without an end tag.
const VOID_ELEMENTS = constant<readonly string[]>([
  'area',
  'base',
  'br',
  'col',
  'embed',
  'hr',
  'img',
  'input',
  'link',
  'meta',
  'source',
  'track',
  'wbr',
]);

const ESCAPED_CHARACTERS = constant<Readonly<Record<string, string>>>({
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
});

// An old child in the middle of a patch of children: its tree, its DOM node, its index among its siblings.
type OldChild = {
  vnode: VNode;
  node: ChildNode;
  index: number;
};

// The tree last rendered into a container.
const renderedTrees = new WeakMap<Element | ShadowRoot, VElement>();

// An element, or what a component makes of its props and children. A component is called at once (it has no state
// and no place in the tree): it may give an element, nothing, or a list (`Fragment`), which a parent's children take in.
function h(tagName: string, props?: VProps | null, ...children: VChildren[]): VElement;
function h<P>(component: VComponent<P>, props?: P | null, ...children: VChildren[]): VElement;
function h(
  type: string | VComponent<Record<string, unknown>>,
  props: VProps | null = null,
  ...children: VChildren[]
): VElement {
  const flat = flatten(children);
  const own = withoutDevProps(props);

  if (typeof type === 'function') {
    // Typed as an element for JSX (`h.JSX.Element`); what is none is only ever a child.
    return withKey(type({ ...own, children: flat }) as VElement, own?.['key']);
  }

  return { tagName: type, props: own, children: flat };
}

// A component's `key` is its element's (`<Row key={id} />` in a list), unless that element has one of its own: a
// component is called at once, so nothing else would remember the key.
function withKey(result: VElement, key: VProps[string]): VElement {
  return key == null || !isElement(result) || result.props?.['key'] != null
    ? result
    : { ...result, props: { ...result.props, key } };
}

// A development build's JSX transform adds where an element was written (`__source`, `__self`): no props of ours.
function withoutDevProps(props: VProps | null): VProps | null {
  if (props === null || !('__source' in props || '__self' in props)) {
    return props;
  }

  const { __source, __self, ...own } = props;

  return own;
}

// The children as one list, whatever their nesting (a list from `map`, a component's result).
function flatten(children: VChildren): VNode[] {
  return Array.isArray(children) ? children.flatMap(flatten) : [children as VNode];
}

// The children alone, without an element around them: `<>…</>`.
function Fragment({ children }: { children?: VChildren }): VChildren {
  return children;
}

// The types of JSX for the factory `h` (`@jsx h`): TypeScript looks them up as `h.JSX`. A namespace, with its
// exports on the declarations: the only form the compiler takes them in.
declare namespace h {
  export namespace JSX {
    export type Element = VElement;
    export type ElementType = string | VComponent<never>;
    export interface ElementChildrenAttribute {
      children: unknown;
    }
    export interface IntrinsicAttributes {
      key?: string | number;
    }
    export interface IntrinsicElements {
      [tagName: string]: VProps & { children?: VChildren };
    }
  }
}

function render(velement: VElement, container: Element | ShadowRoot): void {
  const old = renderedTrees.get(container);

  if (old === undefined || container.firstElementChild === null) {
    container.replaceChildren(renderElement(velement, ''));
  } else {
    patch(container.firstElementChild, old, velement, '');
  }

  renderedTrees.set(container, velement);
}

/**
 * Takes over what `renderToString(velement)` gave, parsed by the browser as the container's first element: the same
 * elements stay (their focus, a typed text), and get what a string cannot have (the handlers, the properties). What
 * differs from `velement` is brought up to date, like a render after another one.
 */
function hydrate(velement: VElement, container: Element | ShadowRoot): void {
  const first = container.firstElementChild;

  if (first === null || first.localName !== velement.tagName.toLowerCase()) {
    container.replaceChildren(renderElement(velement, ''));
  } else {
    patch(first, adopted(first, velement), velement, '');
  }

  renderedTrees.set(container, velement);
}

// The value of every prop of a tree taken from a server's markup: equal to no prop's value.
const SERVED = Object.freeze({});

// The tree an element of the server's markup is, as far as it has the shape of `velement`: its attributes as the
// props, its children as theirs. A child that is nothing (`null`, `false`) is an empty text in a rendered tree and
// nothing in a string: the empty text is put in, so each child has its node. Where a text stands for an element or
// an element for a text, the nodes from there on are taken as they are, and the patch replaces what does not fit.
function adopted(element: Element, velement: VElement): VElement {
  const props: VProps = {};

  // An attribute's name with a value no prop has: the patch sets every prop of the new tree (an attribute of the
  // server may be a property here, which only the patch sets), and takes away the attributes it does not have.
  for (const attribute of element.attributes) {
    props[attribute.name] = SERVED;
  }

  const children: VNode[] = [];
  let node = element.firstChild;
  let fits = true;

  for (const child of velement.children) {
    if (!fits) {
      break;
    }

    if (isElement(child)) {
      fits = node instanceof Element;

      // An element of another kind is replaced by the patch; the ones after it are still taken over.
      if (node instanceof Element) {
        children.push(node.localName === child.tagName.toLowerCase() ? adopted(node, child) : plainTree(node));
        node = node.nextSibling;
      }
    } else if (node instanceof Text && (node.data !== '' || textOf(child) === '')) {
      children.push(node.data);
      node = node.nextSibling;
    } else if (textOf(child) === '') {
      element.insertBefore(document.createTextNode(''), node);
      children.push('');
    } else {
      fits = false;
    }
  }

  for (; node !== null; node = node.nextSibling) {
    children.push(node instanceof Element ? plainTree(node) : (node.textContent ?? ''));
  }

  return { tagName: velement.tagName, props, children };
}

// An element of the server's markup that no element of the new tree stands for, as a tree: only to be replaced.
function plainTree(element: Element): VElement {
  return { tagName: `${element.localName}:server`, props: null, children: [] };
}

// The tree as HTML. Only the props that are attributes in the DOM too (no event handlers, no `key`); `true` an
// attribute without a value.
function renderToString(vnode: VNode): string {
  if (!isElement(vnode)) {
    return escape(textOf(vnode));
  }

  const props: VProps = { ...vnode.props, ...(vnode.tagName === 'svg' ? { xmlns: SVG_NAMESPACE } : null) };
  let attributes = '';

  for (const [name, value] of Object.entries(props)) {
    if (name === 'key' || name.startsWith('on') || value == null || value === false || typeof value === 'object') {
      continue;
    }

    if (typeof value === 'function') {
      throw functionPropError(name);
    }

    attributes += value === true ? ` ${name}` : ` ${name}="${escape(String(value))}"`;
  }

  return VOID_ELEMENTS.includes(vnode.tagName)
    ? `<${vnode.tagName}${attributes}>`
    : `<${vnode.tagName}${attributes}>${vnode.children.map(renderToString).join('')}</${vnode.tagName}>`;
}

function escape(text: string): string {
  return text.replace(/[&<>"]/g, (character) => ESCAPED_CHARACTERS[character] ?? character);
}

function renderElement(velement: VElement, namespace: string): Element {
  const ns = namespace || namespaceOf(velement);
  const element = ns === '' ? document.createElement(velement.tagName) : document.createElementNS(ns, velement.tagName);

  for (const [name, value] of Object.entries(velement.props ?? {})) {
    if (name !== 'key' && value != null && value !== false) {
      updateProp(element, name, value, ns);
    }
  }

  const childNamespace = namespaceOfChildren(velement, ns);

  for (const child of velement.children) {
    element.append(renderNode(child, childNamespace));
  }

  return element;
}

function renderNode(vnode: VNode, namespace: string): Element | Text {
  return isElement(vnode) ? renderElement(vnode, namespace) : document.createTextNode(textOf(vnode));
}

function patchProps(element: Element, oldProps: VProps, newProps: VProps, namespace: string): void {
  for (const name in newProps) {
    const value = newProps[name];

    if (name !== 'key' && value !== oldProps[name]) {
      updateProp(element, name, value, namespace);
    }
  }

  for (const name in oldProps) {
    if (name !== 'key' && !(name in newProps)) {
      updateProp(element, name, null, namespace);
    }
  }
}

// The children that stay at their places, at the start and at the end, are patched in place (all of them, when nothing
// moved: no map, no key strings); only the middle between them is matched by key.
function patchChildren(parent: Element, oldChildren: VNode[], newChildren: VNode[], namespace: string): void {
  let start = 0;
  let oldEnd = oldChildren.length - 1;
  let newEnd = newChildren.length - 1;
  let node = parent.firstChild;

  while (node !== null && start <= oldEnd && start <= newEnd && isSame(oldChildren, start, newChildren, start)) {
    const next = node.nextSibling;

    patch(node, oldChildren[start], newChildren[start], namespace);
    node = next;
    start++;
  }

  node = start <= oldEnd ? parent.childNodes[oldEnd] ?? null : null;

  while (node !== null && start <= oldEnd && start <= newEnd && isSame(oldChildren, oldEnd, newChildren, newEnd)) {
    const previous = node.previousSibling;

    patch(node, oldChildren[oldEnd], newChildren[newEnd], namespace);
    node = previous;
    oldEnd--;
    newEnd--;
  }

  // Patching replaces a node at most, so the old children's nodes are still at their indexes.
  const end = parent.childNodes[oldEnd + 1] ?? null;

  if (start <= oldEnd || start <= newEnd) {
    patchMiddle(parent, oldChildren, newChildren, { start, oldEnd, newEnd, end }, namespace);
  }
}

// Each new child takes the old one of its key (else of its position) and its DOM node; the old ones nobody takes are
// removed. Of old children with the same key, only the first can be taken. Only the nodes outside the longest run that
// kept its order are moved: a move resets a node's state in the browser (focus, a playing video, an iframe, an
// animation). `end`: the node after the middle.
function patchMiddle(
  parent: Element,
  oldChildren: VNode[],
  newChildren: VNode[],
  { start, oldEnd, newEnd, end }: { start: number; oldEnd: number; newEnd: number; end: ChildNode | null },
  namespace: string,
): void {
  const oldByKey = new Map<string, OldChild>();
  const unmatched: ChildNode[] = [];
  let node: ChildNode | null = parent.childNodes[start] ?? null;

  for (let index = start; index <= oldEnd && node !== null; index++, node = node.nextSibling) {
    const key = keyOf(oldChildren[index], index);

    if (oldByKey.has(key)) {
      unmatched.push(node);
    } else {
      oldByKey.set(key, { vnode: oldChildren[index], node, index });
    }
  }

  const matches: (OldChild | undefined)[] = [];

  for (let index = start; index <= newEnd; index++) {
    const key = keyOf(newChildren[index], index);

    matches.push(oldByKey.get(key));
    oldByKey.delete(key);
  }

  for (const { node } of oldByKey.values()) {
    unmatched.push(node);
  }

  for (const node of unmatched) {
    node.remove();
  }

  const staying = longestIncreasing(matches.map((match) => match?.index));
  let reference = end;

  // From the end, so the node after each child is already in place.
  for (let position = matches.length - 1; position >= 0; position--) {
    const match = matches[position];
    const vnode = newChildren[start + position];
    const child = match === undefined ? renderNode(vnode, namespace) : patch(match.node, match.vnode, vnode, namespace);

    if (!staying.has(position)) {
      parent.insertBefore(child, reference);
    }

    reference = child;
  }
}

// The positions of the longest increasing run of `values` (not necessarily adjacent; `undefined` skipped), in
// O(n log n): `tails[length - 1]` is the position of the smallest value that ends a run of that length, `previous`
// links each position to the one before it in its run.
function longestIncreasing(values: readonly (number | undefined)[]): Set<number> {
  const tails: number[] = [];
  const previous: (number | undefined)[] = [];

  for (let position = 0; position < values.length; position++) {
    const value = values[position];

    if (value === undefined) {
      continue;
    }

    let low = 0;
    let high = tails.length;

    while (low < high) {
      const middle = (low + high) >> 1;

      if (values[tails[middle]!]! < value) {
        low = middle + 1;
      } else {
        high = middle;
      }
    }

    previous[position] = low > 0 ? tails[low - 1] : undefined;
    tails[low] = position;
  }

  const result = new Set<number>();

  for (let position = tails.at(-1); position !== undefined; position = previous[position]) {
    result.add(position);
  }

  return result;
}

// The same child: the same key, or both without one at the same position.
function isSame(oldChildren: VNode[], oldIndex: number, newChildren: VNode[], newIndex: number): boolean {
  const oldKey = keyProp(oldChildren[oldIndex]);
  const newKey = keyProp(newChildren[newIndex]);

  return oldKey == null && newKey == null
    ? oldIndex === newIndex
    : oldKey != null && newKey != null && String(oldKey) === String(newKey);
}

// A child's `key` prop, else its position: the two never clash.
function keyOf(vnode: VNode, index: number): string {
  const key = keyProp(vnode);

  return key == null ? `#${index}` : `key:${String(key)}`;
}

function keyProp(vnode: VNode): VProps[string] {
  return isElement(vnode) ? vnode.props?.['key'] : undefined;
}

// Diffs and patches in one pass, and gives the node of the child (a new one where it was replaced). The same object as
// last time is skipped with its whole subtree; a text (also an empty one, for nothing) keeps its node.
function patch(node: ChildNode, oldNode: VNode, newNode: VNode, namespace: string): ChildNode {
  if (oldNode === newNode) {
    return node;
  }

  const ns = namespace || namespaceOf(newNode);
  const oldIsElement = isElement(oldNode);
  const newIsElement = isElement(newNode);

  if (!oldIsElement && !newIsElement) {
    const text = textOf(newNode);

    if (node.nodeValue !== text) {
      node.nodeValue = text;
    }
  } else if (!oldIsElement || !newIsElement || oldNode.tagName !== newNode.tagName) {
    const replacement = renderNode(newNode, ns);

    node.replaceWith(replacement);

    return replacement;
  } else if (node instanceof Element) {
    patchProps(node, oldNode.props ?? {}, newNode.props ?? {}, ns);
    patchChildren(node, oldNode.children, newNode.children, namespaceOfChildren(newNode, ns));
  }

  return node;
}

// A prop is a property of the element where it can be set (`onclick`, `value`, `checked`), else an attribute (`class`,
// `role`, `aria-*`, a read-only property like `form`, everything of an SVG but its handlers).
function updateProp(element: Element, name: string, value: VProps[string], namespace: string): void {
  const target = element as unknown as Record<string, unknown>;

  if (name.startsWith('on')) {
    target[name] = typeof value === 'function' ? value : null;
  } else if (typeof value === 'function') {
    // A function is only ever a property an element has for one (a custom element's `load`).
    if (!isSettable(element, name)) {
      throw functionPropError(name);
    }

    target[name] = value;
  } else if (name === 'style') {
    element.setAttribute('style', typeof value === 'string' ? value : '');
  } else if (namespace === SVG_NAMESPACE || !isSettable(element, name)) {
    if (value == null || value === false) {
      element.removeAttribute(name);
    } else {
      element.setAttribute(name, value === true ? '' : String(value as string | number));
    }
  } else if (value == null || value === false) {
    // The property too: once set, it shows, not the attribute (a checkbox's `checked`, an input's `value`).
    if (typeof target[name] === 'boolean') {
      target[name] = false;
    } else if (typeof target[name] === 'string') {
      target[name] = '';
    } else if (typeof target[name] === 'function') {
      target[name] = null;
    }

    element.removeAttribute(name);
  } else if (value === true) {
    // A boolean property (`hidden`, `disabled`) takes `true` itself: as a text it would be `''`, which is false.
    target[name] = typeof target[name] === 'boolean' ? true : '';
  } else {
    // As it is: a text, a number (`maxLength`), an object (a custom element's `options`).
    target[name] = value;
  }
}

// Only an `on…` prop and a property of the element take a function: elsewhere (e.g. a `ref`) it would become an
// attribute of its source text.
function functionPropError(name: string): TypeError {
  return new TypeError(`vdom: the prop "${name}" is a function; only an event handler (on…) or a property can be one`);
}

// A property that can be set: a field, or an accessor with a setter (not a read-only one like `form` or `list`).
function isSettable(element: Element, name: string): boolean {
  for (let object: object | null = element; object !== null; object = Object.getPrototypeOf(object)) {
    const descriptor = Object.getOwnPropertyDescriptor(object, name);

    if (descriptor !== undefined) {
      return descriptor.writable === true || descriptor.set !== undefined;
    }
  }

  return false;
}

// The children of an SVG's `<foreignObject>` are HTML again.
function namespaceOfChildren(velement: VElement, namespace: string): string {
  return velement.tagName === 'foreignObject' ? '' : namespace;
}

function namespaceOf(vnode: VNode): string {
  return isElement(vnode) && vnode.tagName === 'svg' ? SVG_NAMESPACE : '';
}

function isElement(vnode: VNode): vnode is VElement {
  return vnode !== null && typeof vnode === 'object';
}

// The text of a child that is no element: `null`, `undefined` and booleans are nothing.
function textOf(vnode: Exclude<VNode, VElement>): string {
  return vnode == null || typeof vnode === 'boolean' ? '' : String(vnode);
}

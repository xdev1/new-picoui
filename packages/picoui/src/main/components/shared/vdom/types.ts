export type { VChildren, VComponent, VElement, VEventHandler, VNode, VProps };

/**
 * An event handler (an `on…` prop). Its parameter is a method's, so a handler of a more specific event fits too
 * (`(event: MouseEvent) => void`).
 */
type VEventHandler = { handle(event: Event): void }['handle'];

/**
 * The props of an element: an attribute or a property each, `on…` an event handler, `key` its identity among its
 * siblings. `null`, `undefined` and `false` leave it out. An object is always a property (a custom element's
 * `options`).
 */
type VProps = Record<string, string | number | boolean | VEventHandler | object | null | undefined>;

/** An element: what `h` returns. */
type VElement = {
  tagName: string;
  props: VProps | null;
  children: VNode[];
};

/**
 * A child: an element, a text (a number as its text), or nothing (`null`, `undefined`, a boolean: so
 * `isOpen && h(…)` works).
 */
type VNode = string | number | boolean | VElement | null | undefined;

/** What `h` takes as children: children and lists of them, as deep as they nest. */
type VChildren = VNode | readonly VChildren[];

/** A component: a function of its props (with its `children`) that gives what to render in its place. */
type VComponent<P> = (props: P) => VChildren;

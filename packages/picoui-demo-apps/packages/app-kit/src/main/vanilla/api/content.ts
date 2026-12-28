import type { ItemContent } from 'picoui';

import type { AppKit } from './kit.js';

export type { ViewComponent, ViewContent };

/**
 * What the app shows at a place: a text, a DOM node, a function that makes one, or what a framework
 * renders whose entry of picoui the app imports: with `picoui/lit` a template (`` html`…` ``).
 * Nothing: `null`, `undefined`, `false`.
 */
type ViewContent = ItemContent | Node | string | number | false | null | undefined;

/**
 * A component of the app's, in one of two forms:
 * - A function of its props that gives its content. It gets the app as `kit`, and is called again
 *   when something it read there changed. It has no state of its own.
 * - The class of a custom element, which gets the props as its properties; its `kitOf(this)` is the
 *   app. The kit registers a class that is not registered.
 */
type ViewComponent<P = object> =
  | ((props: P & { readonly kit: AppKit }) => ViewContent)
  | (new() => HTMLElement & P);

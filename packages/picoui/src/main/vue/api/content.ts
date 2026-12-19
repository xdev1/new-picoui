import type { Component, VNode, VNodeArrayChildren } from 'vue';

export type { VueContent };

/**
 * What the app gives an element to show at one of its places (a dialog's content, a toast's
 * message, a table's cell):
 *
 * - a text or a number: the element's own text;
 * - a component, or a function that renders (`() => h(…)`), whose reactive state renders it again;
 * - a node of Vue's: `h(CustomerForm, { customer })`;
 * - a DOM node of the app's.
 *
 * Vue renders it in the tree of the app's `AppRoot`, so what the app provides reaches it.
 */
type VueContent = string | number | boolean | null | undefined | VNode | VNodeArrayChildren | Component | Node;

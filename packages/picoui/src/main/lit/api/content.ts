import type { TemplateResult } from 'lit';

export type { LitContent };

/**
 * What the app gives an element to show at one of its places (a dialog's content, a toast's
 * message, a table's cell):
 *
 * - a template of Lit's: `` html`Delete <b>${name}</b>?` ``;
 * - a text or a number: the element's own text;
 * - a DOM node of the app's;
 * - nothing: `null`, `undefined`, `false`.
 */
type LitContent = string | number | boolean | null | undefined | TemplateResult | Node;

import { constant } from '../utils.js';

export type { HtmlValue };
export { attr, classNames, HtmlText, html };

// Markup that is safe already: a template inserts it as it is, and escapes every other value.
class HtmlText {
  readonly text: string;

  constructor(text: string) {
    this.text = text;
  }

  toString(): string {
    return this.text;
  }
}

// What a template takes: markup, a text or a number (escaped), nothing (`null`, `undefined`, a boolean), or a list of
// them.
type HtmlValue = HtmlText | string | number | boolean | null | undefined | readonly HtmlValue[];

const escapedCharacters: Readonly<Record<string, string>> = constant({
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  '\'': '&#39;',
});

// A tagged template: html`<b>${name}</b>`. Every value is escaped (in a text and in a quoted attribute alike), except
// markup made by `html` or `attr`.
function html(strings: TemplateStringsArray, ...values: readonly HtmlValue[]): HtmlText {
  return new HtmlText(String.raw({ raw: strings }, ...values.map(toHtml)));
}

// An attribute that may be left out: none for `null`, `undefined` and `false`; without a value for `true`.
function attr(name: string, value: string | number | boolean | null | undefined): HtmlText {
  if (value == null || value === false) {
    return new HtmlText('');
  }

  return new HtmlText(value === true ? ` ${name}` : ` ${name}="${escaped(String(value))}"`);
}

// The value of a `class` attribute: the names whose value is true. `classNames({ cell: true, 'cell--chosen': chosen })`.
function classNames(classes: Readonly<Record<string, boolean>>): string {
  return Object.keys(classes).filter((name) => classes[name]).join(' ');
}

function toHtml(value: HtmlValue): string {
  if (value == null || typeof value === 'boolean') {
    return '';
  }

  if (value instanceof HtmlText) {
    return value.text;
  }

  return typeof value === 'object' ? value.map(toHtml).join('') : escaped(String(value));
}

function escaped(text: string): string {
  return text.replace(/[&<>"']/g, (character) => escapedCharacters[character] ?? character);
}

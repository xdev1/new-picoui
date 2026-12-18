import { constant } from '../core/utils.js';

export type { HtmlValue };
export { attr, classMap, HtmlText, html };

// Markup that is already safe: a value of it is inserted as it is, every other value escaped.
class HtmlText {
  readonly text: string;

  constructor(text: string) {
    this.text = text;
  }

  toString(): string {
    return this.text;
  }
}

// What a template takes: markup, a text or number (escaped), nothing (`null`, `undefined`, `false`), or a list of them.
type HtmlValue = HtmlText | string | number | boolean | null | undefined | readonly HtmlValue[];

const ESCAPED_CHARACTERS = constant<Readonly<Record<string, string>>>({
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  '\'': '&#39;',
});

// A tagged template: html`<b>${name}</b>`. Every value is escaped (in a text and in a quoted attribute alike), except
// markup made by `html` itself.
function html(strings: TemplateStringsArray, ...values: readonly HtmlValue[]): HtmlText {
  let text = strings[0] ?? '';

  values.forEach((value, index) => {
    text += toHtml(value) + (strings[index + 1] ?? '');
  });

  return new HtmlText(text);
}

// An attribute that may be left out: `null`, `undefined` and `false` none, `true` one without a value.
function attr(name: string, value: string | number | boolean | null | undefined): HtmlText {
  return new HtmlText(
    value == null || value === false ? '' : value === true ? ` ${name}` : ` ${name}="${escape(String(value))}"`,
  );
}

function toHtml(value: HtmlValue): string {
  if (value == null || value === false || value === true) {
    return '';
  }

  if (value instanceof HtmlText) {
    return value.text;
  }

  return Array.isArray(value) ? value.map(toHtml).join('') : escape(String(value));
}

function escape(text: string): string {
  return text.replace(/[&<>"']/g, (character) => ESCAPED_CHARACTERS[character] ?? character);
}

// A `class` attribute's value from the names whose value is truthy: `classMap({ cell: true, selected })`.
function classMap(classes: Readonly<Record<string, unknown>>): string {
  return Object.keys(classes).filter((name) => classes[name]).join(' ');
}

/** @jsxRuntime classic */
/** @jsx h */
import { BadgeElement, LinkElement } from 'picoui';
import type { VElement, VNode } from 'picoui/internal';
import { component, createHost, createRegistry, css, h } from 'picoui/internal';

import type { ValueContent, ValuePart } from './value-content.js';

export { ValueElement };

const linkTag = createRegistry('app-kit-link', () => class extends LinkElement {});
const badgeTag = createRegistry('app-kit-badge', () => class extends BadgeElement {});

/**
 * A value that is more than a plain text: its links, its badges, a text with its lines (`parts`, see
 * `valueContentOf()`). Inline, in the text's look around it. A link within the app is one to its hash, which the
 * router follows.
 */
class ValueElement extends component({
  props: {
    parts: {
      type: Array,
      default: [] as readonly ValuePart[],
    },
  },
  styles: css`
    :host {
      white-space: pre-line;
    }

    .muted {
      color: var(--ui-muted-text-color);
      font-weight: normal;
    }

    /* A list's items; a table wider than its place scrolls. */
    .items {
      overflow-x: auto;
      overscroll-behavior-x: none;
      white-space: normal;

      table {
        border-collapse: collapse;
      }

      th,
      td {
        padding: 0.3em 0.75em;
        border-bottom: 1px solid var(--ui-divider-color);
        text-align: start;
        vertical-align: top;
      }

      :is(th, td):first-child {
        padding-inline-start: 0;
      }

      th {
        padding-top: 0;
        color: var(--ui-muted-text-color);
        font-weight: normal;
      }

      .number {
        text-align: end;
      }
    }
  `,
}) {
  constructor() {
    super();
    createHost(this, () => this.#render());
  }

  #render(): VElement {
    return <span>{this.parts.map(partOf)}</span>;
  }
}

const contentOf = (content: ValueContent): VNode[] => (typeof content === 'string' ? [content] : content.map(partOf));

function tableOf({ columns, rows }: NonNullable<ValuePart['table']>): VElement {
  const classOf = (index: number) => (columns[index]?.numeric ? 'number' : '');

  return (
    <div class="items">
      <table>
        <thead>
          <tr>{columns.map(({ label }, index) => <th class={classOf(index)}>{label}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((cells) => <tr>{cells.map((cell, index) => <td class={classOf(index)}>{contentOf(cell)}</td>)}
          </tr>)}
        </tbody>
      </table>
    </div>
  );
}

function partOf({ text, href, external = false, tone, muted = false, table }: ValuePart): VNode {
  if (table !== undefined) {
    return tableOf(table);
  }

  if (href !== undefined) {
    return h(linkTag(), { href, target: external ? '_blank' : '', rel: external ? 'noreferrer' : '' }, text);
  }

  if (muted) {
    return <span class="muted">{text}</span>;
  }

  return tone === undefined ? text : h(badgeTag(), { tone }, text);
}

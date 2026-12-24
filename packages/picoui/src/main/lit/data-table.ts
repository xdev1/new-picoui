import type { RootPart } from 'lit';
import { render } from 'lit';

import { createRegistry } from '../components/shared/registry.js';
import type { TableControllerOptions as ElementTableControllerOptions } from '../index.js';
import { createDataTableController as createElementController } from '../index.js';
import { createOptionsConverter } from '../wrappers/table-options.js';
import type { LitContent, TableController, TableControllerOptions } from './api/index.js';

export { createDataTableController };

/**
 * A data table's parts (its source, columns, filters, actions, …) and its remote control, with Lit content: a cell, a
 * row's details, a group's header, an own filter or editor and the titles may be templates.
 *
 * ```ts
 * const controller = createDataTableController<User>({
 *   source: loadUsers,
 *   columns: [{ key: 'name', render: (user) => html`<b>${user.name}</b>` }],
 * });
 *
 * html`<ui-data-table .controller=${controller}></ui-data-table>`;
 * ```
 */
function createDataTableController<Row>(options: TableControllerOptions<Row>): TableController<Row> {
  const convert = createOptionsConverter<LitContent, Row>(
    options.rowKey ?? ('id' as keyof Row & string),
    (_name, content) => (content instanceof Node ? content : nodeOf(content)),
  );

  const controller = createElementController<Row>(convert(options) as ElementTableControllerOptions<Row>);
  const update = controller.update;

  // The same object: the table knows its controllers by their identity.
  return Object.assign(
    controller as TableController<Row>,
    {
      update: (changes) => update(convert(changes)),
    } satisfies Pick<TableController<Row>, 'update'>,
  );
}

type ContentElement = HTMLElement & { show(content: LitContent): void };

// A template's content as a node of its own, which the table places and drops as it needs: while it is out of the
// document, its directives are disconnected, so a cell of an old page keeps no subscription.
const contentTagOf = createRegistry('lit-content', () =>
  class extends HTMLElement implements ContentElement {
    #part: RootPart | undefined;

    show(content: LitContent): void {
      // No box of its own: the content is laid out in its place.
      this.style.display = 'contents';
      this.#part = render(content, this, { isConnected: this.isConnected });
    }

    connectedCallback(): void {
      this.#part?.setConnected(true);
    }

    disconnectedCallback(): void {
      this.#part?.setConnected(false);
    }
  });

function nodeOf(content: LitContent): Node {
  const element = document.createElement(contentTagOf()) as ContentElement;

  element.show(content);

  return element;
}

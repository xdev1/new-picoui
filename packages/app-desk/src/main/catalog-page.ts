import { html, LitElement } from 'lit';

import type { TableController } from 'picoui';
import { createDataTableController, DialogsController, singleRowAction } from 'picoui';
import 'picoui/button';
import 'picoui/data-table';
import 'picoui/page-header';

import type { CatalogApp } from './apps.js';
import { appRecordOf, messageOf } from './apps.js';
import { backend } from './backend.js';
import { pageStyles } from './page-styles.js';

/** The catalog, for the operators: the registered apps, to register one and to remove one. Fires `desk-change`. */
class DeskCatalogPage extends LitElement {
  static override styles = pageStyles;

  readonly #dialogs = new DialogsController(this);

  readonly #table: TableController<CatalogApp> = createDataTableController<CatalogApp>({
    source: async () => {
      const rows = await backend().catalog.list();

      return { rows, total: rows.length };
    },
    rowKey: 'id',
    columns: [
      { key: 'name' },
      { key: 'description', width: 2 },
      { key: 'module', width: 2 },
      { key: 'dependencies', header: 'Needs', render: (app) => app.dependencies.join(', ') },
    ],
    actions: [
      singleRowAction<CatalogApp>('remove', (app) => this.#remove(app), { label: 'Remove', danger: true }),
    ],
    empty: 'No apps registered yet.',
  });

  override render() {
    return html`
      <ui-page-header heading="Catalog" subheading="The apps the workspaces of this instance can install.">
        <ui-button slot="actions" type="button" variant="primary" @click=${this.#register}>Register app</ui-button>
      </ui-page-header>

      <ui-data-table .controller=${this.#table} footer="none"></ui-data-table>
    `;
  }

  async #register() {
    const answer = await this.#dialogs.prompt({
      title: 'Register app',
      label: 'Module URL',
      placeholder: '/apps/notes/index.ts',
      required: true,
      buttons: { confirm: 'Register' },
    });

    if (!answer.canceled) {
      await this.#run(async () => backend().catalog.register(await appRecordOf(answer.value)));
    }
  }

  async #remove(app: CatalogApp) {
    const answer = await this.#dialogs.confirm({
      critical: true,
      content: `Remove "${app.name}" from the catalog? Every workspace loses it, with its data.`,
      buttons: { confirm: 'Remove' },
    });

    if (!answer.canceled) {
      await this.#run(() => backend().catalog.remove(app.id));
    }
  }

  async #run(change: () => Promise<void>) {
    try {
      await change();
      await this.#table.reload();
      this.dispatchEvent(new Event('desk-change'));
    } catch (error) {
      void this.#dialogs.error({ content: messageOf(error) });
    }
  }
}

customElements.define('desk-catalog-page', DeskCatalogPage);

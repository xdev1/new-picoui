import { css, html, LitElement } from 'lit';

import { DialogsController } from 'picoui';
import 'picoui/button';
import 'picoui/card';
import 'picoui/grid';
import 'picoui/page-header';
import 'picoui/status-view';
import 'picoui/text';

import { messageOf } from './apps.js';
import { pageStyles } from './page-styles.js';
import type { Tenant } from './tenants.js';
import { createTenant } from './tenants.js';

/**
 * The user's tenants, to open one, and the way to a new one. Fires `desk-open` (its detail: the path to show); a new
 * tenant is opened after `desk-change`.
 */
class DeskWorkspacesPage extends LitElement {
  static override properties = {
    tenants: { attribute: false },
    creatable: { attribute: false },
  };

  static override styles = [
    pageStyles,
    css`
      :host {
        max-width: 60rem;
        margin-inline: auto;
      }
    `,
  ];

  declare tenants: readonly Tenant[];
  /** Whether the user may create a tenant. */
  declare creatable: boolean;

  readonly #dialogs = new DialogsController(this);

  constructor() {
    super();

    this.tenants = [];
    this.creatable = false;
  }

  override render() {
    const create = this.creatable
      ? html`<ui-button slot="actions" type="button" variant="primary" @click=${this.#create}>
          Create workspace
        </ui-button>`
      : '';

    return html`
      <ui-page-header heading="Your workspaces" subheading="Each has its own members, apps and data.">
        ${create}
      </ui-page-header>

      ${
      this.tenants.length === 0
        ? html`
          <ui-status-view
            kind="empty"
            heading="No workspace yet"
            message=${
          this.creatable
            ? 'Create one, or ask an administrator to add you to theirs.'
            : 'Ask an administrator to add you to theirs.'
        }
          ></ui-status-view>
        `
        : html`
          <ui-grid min-column-width="16em">
            ${
          this.tenants.map((tenant) =>
            html`
                <ui-card heading=${tenant.name}>
                  <ui-text size="small">/${tenant.slug} · ${
              tenant.role === 'admin' ? 'Administrator' : 'Member'
            }</ui-text>
                  <ui-button slot="footer" type="button" @click=${() => this.#open(tenant.slug)}>Open</ui-button>
                </ui-card>
              `
          )
        }
          </ui-grid>
        `
    }
    `;
  }

  #open(path: string) {
    this.dispatchEvent(new CustomEvent('desk-open', { detail: path }));
  }

  async #create() {
    const answer = await this.#dialogs.prompt({
      title: 'Create workspace',
      label: 'Name',
      required: true,
      buttons: { confirm: 'Create' },
    });

    if (answer.canceled) {
      return;
    }

    try {
      const slug = await createTenant(answer.value);

      this.dispatchEvent(new Event('desk-change'));
      this.#open(slug);
    } catch (error) {
      void this.#dialogs.error({ content: messageOf(error) });
    }
  }
}

customElements.define('desk-workspaces-page', DeskWorkspacesPage);

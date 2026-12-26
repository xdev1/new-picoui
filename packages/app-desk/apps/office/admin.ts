import { css, html, LitElement } from 'lit';

import { ToastsController } from 'picoui';
import 'picoui/button';
import 'picoui/form-actions';
import 'picoui/form-layout';
import 'picoui/page-header';
import 'picoui/password-field';
import 'picoui/status-view';
import 'picoui/switch';
import 'picoui/text-field';

import type { AppHost } from '../../src/main/apps.js';
import type { OfficeSettings } from './ports.js';
import { officeOf } from './ports.js';

export { OfficeAdmin };

/** The app's administration: the tenant's document server, its address and its secret. */
class OfficeAdmin extends LitElement {
  static override properties = {
    host: { attribute: false },
    settings: { state: true },
    error: { state: true },
    saving: { state: true },
  };

  static override styles = css`
    :host {
      display: block;
    }

    ui-page-header {
      margin-block-end: 1rem;
    }

    form {
      max-width: 40rem;
    }
  `;

  /** Set by the shell before the element is connected. */
  declare host: AppHost | null;
  /** What is set; `null`: not loaded yet. */
  declare settings: OfficeSettings | null;
  declare error: string;
  declare saving: boolean;

  readonly #toasts = new ToastsController(this);

  constructor() {
    super();

    this.host = null;
    this.settings = null;
    this.error = '';
    this.saving = false;
  }

  override connectedCallback() {
    super.connectedCallback();
    void this.#load();
  }

  async #load() {
    if (!this.host) {
      return;
    }

    try {
      this.settings = await (await officeOf(this.host)).settings();
      this.error = '';
    } catch (error) {
      this.error = messageOf(error);
    }
  }

  override render() {
    const { settings } = this;

    return html`
      <ui-page-header
        heading="Document server"
        subheading="The Euro-Office document server that edits this workspace's documents, and what its editor offers."
      ></ui-page-header>

      ${
      this.error !== ''
        ? html`<ui-status-view kind="error" message=${this.error}></ui-status-view>`
        : settings === null
        ? html`<ui-status-view heading="Loading…"></ui-status-view>`
        : html`
          <form @submit=${this.#save}>
            <ui-form-layout labels="aside">
              <ui-text-field
                name="server"
                label="Address"
                description="As the members' browsers reach it"
                placeholder="https://office.example.com"
                required
                .value=${settings.server}
              ></ui-text-field>
              <ui-password-field
                name="secret"
                label="Secret"
                description=${
          settings.hasSecret ? 'The server\'s JWT secret. Empty: as it is' : 'The server\'s JWT secret'
        }
                ?required=${!settings.hasSecret}
                autocomplete="new-password"
              ></ui-password-field>
              <ui-switch
                name="chat"
                label="Chat in the editor"
                description="The editor's own chat between those who edit a document together"
                ?checked=${settings.chat}
              ></ui-switch>
              <ui-form-actions>
                <ui-button variant="primary" ?disabled=${this.saving}>Save</ui-button>
              </ui-form-actions>
            </ui-form-layout>
          </form>
        `
    }
    `;
  }

  async #save(event: SubmitEvent) {
    event.preventDefault();

    const { host } = this;

    if (!host || !(event.target instanceof HTMLFormElement)) {
      return;
    }

    const data = new FormData(event.target);
    const server = String(data.get('server') ?? '').trim().replace(/\/+$/, '');
    const secret = String(data.get('secret') ?? '');
    const chat = data.has('chat');

    this.saving = true;

    try {
      await (await officeOf(host)).saveSettings({ server, chat }, secret === '' ? null : secret);
      this.#toasts.success('Saved');
      event.target.reset();
      await this.#load();
    } catch (error) {
      this.#toasts.error(messageOf(error));
    } finally {
      this.saving = false;
    }
  }
}

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

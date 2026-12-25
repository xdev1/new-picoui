import { css, html, LitElement, nothing } from 'lit';

import 'picoui/status-view';

import { appFilesOf } from './app-files.js';
import type { AppHost, AppRecord, ShellHost } from './apps.js';
import { loadAppModule } from './apps.js';
import { appEventsOf } from './events.js';

/** An installed app: its module loaded, its element (with `admin`, the one for the administration) made and shown. */
class DeskAppView extends LitElement {
  static override properties = {
    app: { attribute: false },
    host: { attribute: false },
    admin: { type: Boolean },
    element: { state: true },
    error: { state: true },
  };

  static override styles = css`
    :host,
    ::slotted(*) {
      display: block;
      height: 100%;
    }
  `;

  declare app: AppRecord | null;
  declare host: ShellHost | null;
  declare admin: boolean;
  /** The app's element, once its module is loaded. */
  declare element: HTMLElement | null;
  declare error: string;

  constructor() {
    super();

    this.app = null;
    this.host = null;
    this.admin = false;
    this.element = null;
    this.error = '';
  }

  // The app's element is in the light DOM, in the default slot: the page's styles and an app's own queries reach it.
  override render() {
    if (this.error) {
      return html`
        <ui-status-view
          kind="error"
          heading="The app could not be started"
          message=${this.error}
        ></ui-status-view>
      `;
    }

    return this.element ? html`<slot></slot>` : nothing;
  }

  override willUpdate(changed: Map<string, unknown>) {
    if (changed.has('app') || changed.has('admin')) {
      void this.#start();
    }
  }

  async #start() {
    const { app, host } = this;

    this.element?.remove();
    this.element = null;
    this.error = '';

    if (!app || !host) {
      return;
    }

    try {
      const module = await loadAppModule(app.module);
      const appElement = this.admin ? module.admin : module.element;

      if (!appElement) {
        throw new Error('The app has nothing to administer.');
      }

      const tag = customElements.getName(appElement) ?? `desk-app-${app.id}${this.admin ? '-admin' : ''}`;

      if (!customElements.get(tag)) {
        customElements.define(tag, appElement);
      }

      // Another app was chosen while this one loaded.
      if (this.app !== app) {
        return;
      }

      const appHost: AppHost = {
        ...host,
        files: appFilesOf(host.tenant.id, app.id),
        events: appEventsOf(host.tenant.id, host.user.id, app.id),
      };
      const element = Object.assign(document.createElement(tag), { host: appHost });

      this.append(element);
      this.element = element;
    } catch (error) {
      console.error(`The app "${app.id}" could not be started.`, error);

      if (this.app === app) {
        this.error = error instanceof Error ? error.message : String(error);
      }
    }
  }
}

customElements.define('desk-app-view', DeskAppView);

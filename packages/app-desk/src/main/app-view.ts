import { css, html, LitElement, nothing } from 'lit';

import 'picoui/status-view';

import { appFilesOf } from './app-files.js';
import type { AppHost, AppRecord, ShellHost } from './apps.js';
import { loadAppModule } from './apps.js';
import { appEventsOf } from './events.js';
import { appRouteOf } from './routes.js';

export type { DeskAppView };

/** An installed app: its module loaded, its element (with `admin`, the one for the administration) made and shown. */
class DeskAppView extends LitElement {
  static override properties = {
    app: { attribute: false },
    host: { attribute: false },
    base: { attribute: false },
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
  /** The path the app is shown at (`acme/notes`): what follows it in the page's URL is the app's route. */
  declare base: string;
  declare admin: boolean;
  /** The app's element, once its module is loaded. */
  declare element: HTMLElement | null;
  declare error: string;

  constructor() {
    super();

    this.app = null;
    this.host = null;
    this.base = '';
    this.admin = false;
    this.element = null;
    this.error = '';
  }

  /** Ends the route of the app's element. */
  #endRoute: (() => void) | undefined;

  override disconnectedCallback() {
    super.disconnectedCallback();
    this.#endRoute?.();
    this.#endRoute = undefined;
  }

  // The app's element is in the light DOM, in the default slot: the page's styles and an app's own queries reach it.
  /** Whether there is something to show: the app's element, or why it could not be started. */
  get ready(): boolean {
    return this.element !== null || this.error !== '';
  }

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
    const before = changed.get('app') as AppRecord | null | undefined;

    // Not for the same app loaded again (the shell's list after a change of the administration): a kept app stays.
    const sameApp = changed.has('app') && before?.id === this.app?.id && before?.module === this.app?.module;

    if ((changed.has('app') && !sameApp) || changed.has('admin')) {
      void this.#start();
    }
  }

  async #start() {
    const { app, host } = this;

    this.element?.remove();
    this.element = null;
    this.#endRoute?.();
    this.#endRoute = undefined;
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
      if (this.app?.id !== app.id) {
        return;
      }

      const { route, end } = appRouteOf(this.base);

      this.#endRoute = end;

      const appHost: AppHost = {
        ...host,
        route,
        files: appFilesOf(host.tenant.id, app.id),
        events: appEventsOf(host.tenant.id, host.user.id, app.id),
      };
      const element = Object.assign(document.createElement(tag), { host: appHost });

      // An app's sidebars (its parts `desk-sidebar` and `desk-sidebar-line`) get their look from the page's stylesheet.
      element.setAttribute('exportparts', 'desk-sidebar, desk-sidebar-line');

      this.append(element);
      this.element = element;
    } catch (error) {
      console.error(`The app "${app.id}" could not be started.`, error);

      if (this.app?.id === app.id) {
        this.error = error instanceof Error ? error.message : String(error);
      }
    }

    // The shell shows the view from now on: until then the page before it stays.
    if (this.app?.id === app.id) {
      this.dispatchEvent(new Event('desk-ready', { bubbles: true, composed: true }));
    }
  }
}

customElements.define('desk-app-view', DeskAppView);

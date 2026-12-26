import { css, html, LitElement } from 'lit';
import { keyed } from 'lit/directives/keyed.js';

import 'picoui/status-view';

import type { AppHost, AppManifest } from '../../src/main/apps.js';
import { OfficeAdmin } from './admin.js';
import './editor.js';
import type { OfficeSession } from './ports.js';
import { officeOf } from './ports.js';

export { manifest, OfficeAdmin as admin, OfficeApp as element };

const icon = `url("data:image/svg+xml,${
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="black" stroke-width="1.75" '
      + 'stroke-linecap="round" stroke-linejoin="round"><path d="M14 3v4a1 1 0 0 0 1 1h4M17 21H7a2 2 0 0 1-2-2V5a2 2 0 '
      + '0 1 2-2h7l5 5v11a2 2 0 0 1-2 2M9 9h1M9 13h6M9 17h6"/></svg>',
  )
}")`;

const manifest: AppManifest = {
  id: 'office',
  name: 'Office',
  description: 'Text documents, spreadsheets and presentations of Files, edited in the browser.',
  icon,
  dependencies: ['files'],
  fileHandlers: [
    {
      extensions: ['docx', 'xlsx', 'pptx', 'odt', 'ods', 'odp', 'doc', 'xls', 'ppt', 'rtf', 'csv'],
      label: 'Edit in Office',
    },
  ],
};

/**
 * Office: a document of Files in the editor of the tenant's Euro-Office document server. It has no documents of
 * its own: Files leads here with a file (the route `file/<its id>`), as the app's file handlers say.
 */
class OfficeApp extends LitElement {
  static override properties = {
    host: { attribute: false },
    file: { state: true },
    unknown: { state: true },
    session: { state: true },
    error: { state: true },
  };

  static override styles = css`
    :host {
      display: block;
      height: 100%;
    }

    ui-status-view {
      padding-block: 3rem;
    }
  `;

  /** Set by the shell before the element is connected. */
  declare host: AppHost | null;
  /** The id of the shown file, in Files; `''`: none. */
  declare file: string;
  /** The route's path names no place of the app. */
  declare unknown: boolean;
  /** The shown file in the editor, once the gateway opened it. */
  declare session: OfficeSession | null;
  declare error: string;

  #endRoute: (() => void) | undefined;

  constructor() {
    super();

    this.host = null;
    this.file = '';
    this.unknown = false;
    this.session = null;
    this.error = '';
  }

  override connectedCallback() {
    super.connectedCallback();
    this.#endRoute = this.host?.route.onChange(this.#followRoute);
    this.#followRoute();
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    this.#endRoute?.();
    this.#endRoute = undefined;
  }

  /** The route's path as the place: `''`, or `file/<a file's id>`. */
  readonly #followRoute = () => {
    const [first = '', id = '', ...more] = (this.host?.route.path ?? '').split('/').map(decodeURIComponent);
    const file = first === 'file' && more.length === 0 ? id : '';

    this.unknown = first !== '' && file === '';

    if (file !== this.file) {
      this.file = file;
      this.session = null;
      this.error = '';

      if (file !== '') {
        void this.#open(file);
      }
    }
  };

  async #open(file: string) {
    const { host } = this;

    if (!host) {
      return;
    }

    try {
      const { language, locale } = host;
      const session = await (await officeOf(host)).open(file, { language, locale, dark: this.#isDark() });

      // The user went on meanwhile.
      if (this.file === file) {
        this.session = session;
      }
    } catch (error) {
      if (this.file === file) {
        this.error = error instanceof Error ? error.message : String(error);
      }
    }
  }

  /** Whether the app is shown in a dark color scheme: asked by a color that differs in the two. */
  #isDark(): boolean {
    const { color } = this.style;

    this.style.color = 'light-dark(rgb(0 0 0), rgb(255 255 255))';

    const dark = getComputedStyle(this).color === 'rgb(255, 255, 255)';

    this.style.color = color;

    return dark;
  }

  override render() {
    const { session } = this;

    // No frame of the app's own around the editor: the document server's page has its own title and bars.
    return this.unknown
      ? html`<ui-status-view kind="not-found"></ui-status-view>`
      : this.error !== ''
      ? html`
        <ui-status-view kind="error" heading="The document could not be opened" message=${this.error}></ui-status-view>
      `
      : this.file === ''
      ? html`
        <ui-status-view
          kind="empty"
          heading="No document open"
          message="Open a document from Files: its action &quot;Edit in Office&quot;."
        ></ui-status-view>
      `
      : session
      ? keyed(
        this.file,
        html`
          <desk-office-editor
            .server=${session.server}
            .config=${session.config}
            @office-error=${(event: CustomEvent<string>) => {
          this.error = event.detail;
        }}
          ></desk-office-editor>
        `,
      )
      : html`<ui-status-view heading="Loading…"></ui-status-view>`;
  }
}

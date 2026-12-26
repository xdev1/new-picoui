export type { OfficeEditor };
export { EDITOR_TAG };

/** What the document server's script gives the page (`DocsAPI`), as far as the app uses it. */
type DocsApi = {
  DocEditor: new(placeholderId: string, config: Readonly<Record<string, unknown>>) => { destroyEditor(): void };
};

/** The script of each document server, by its address: loaded once. */
const apis = new Map<string, Promise<DocsApi>>();

/** The height of the colored line on top of the document server's page, which the element cuts off, in pixels. */
const TOP_LINE = 6;

let editors = 0;

/** Loads a document server's script, which defines the page's `DocsAPI`. */
function apiOf(server: string): Promise<DocsApi> {
  return apis.getOrInsertComputed(server, () =>
    new Promise<DocsApi>((resolve, reject) => {
      const script = document.createElement('script');

      script.src = `${server.replace(/\/+$/, '')}/web-apps/apps/api/documents/api.js`;

      script.onload = () => {
        const api = (globalThis as { DocsAPI?: DocsApi }).DocsAPI;

        if (api) {
          resolve(api);
        } else {
          reject(new Error('The document server\'s script is not the editor\'s.'));
        }
      };

      script.onerror = () => {
        apis.delete(server);
        reject(new Error(`The document server at ${server} cannot be reached.`));
      };

      document.head.append(script);
    }));
}

/**
 * The editor of a Euro-Office document server (the API of ONLYOFFICE Docs, whose fork it is), around a document:
 * the server's script puts an `<iframe>` in the element's place. `server` and `config` are set before it is
 * connected; another document is another element.
 */
class OfficeEditor extends HTMLElement {
  server = '';
  config: Readonly<Record<string, unknown>> | null = null;

  #editor: { destroyEditor(): void } | undefined;
  #connections = 0;

  connectedCallback() {
    this.style.display = 'block';
    this.style.height = '100%';
    this.style.overflow = 'hidden';
    void this.#start(++this.#connections);
  }

  disconnectedCallback() {
    this.#connections += 1;
    this.#editor?.destroyEditor();
    this.#editor = undefined;
    this.replaceChildren();
  }

  async #start(connection: number) {
    const { server, config } = this;

    if (server === '' || !config) {
      return;
    }

    try {
      const api = await apiOf(server);

      // Disconnected, or connected again, meanwhile.
      if (connection !== this.#connections) {
        return;
      }

      const target = Object.assign(document.createElement('div'), { id: `desk-office-editor-${++editors}` });

      this.replaceChildren(target);

      // The script looks its placeholder up in the document, once, when the editor is made; here it is in a shadow
      // tree, which the document's lookup does not reach. So the lookup finds it for that moment.
      const find = document.getElementById;

      document.getElementById = (id: string) => (id === target.id ? target : find.call(document, id));

      try {
        this.#editor = new api.DocEditor(target.id, { ...config, width: '100%', height: '100%' });
      } finally {
        document.getElementById = find;
      }

      // The page is another origin's, so no style reaches into it: its frame is moved up by the line instead.
      const frame = this.querySelector('iframe');

      if (frame) {
        frame.style.marginTop = `-${TOP_LINE}px`;
        frame.style.height = `calc(100% + ${TOP_LINE}px)`;
      }
    } catch (error) {
      this.dispatchEvent(
        new CustomEvent('office-error', { detail: error instanceof Error ? error.message : String(error) }),
      );
    }
  }
}

const EDITOR_TAG = 'desk-office-editor';

if (!customElements.get(EDITOR_TAG)) {
  customElements.define(EDITOR_TAG, OfficeEditor);
}

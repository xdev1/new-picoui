import { css, html, LitElement } from 'lit';

import type { TableController } from 'picoui';
import { createDataTableController, DialogsController, singleRowAction, ToastsController } from 'picoui';
import 'picoui/button';
import 'picoui/data-table';
import 'picoui/page-header';
import 'picoui/password-field';
import 'picoui/select-field';
import 'picoui/text-field';

import type { AppHost } from '../../src/main/apps.js';
import type { Mount, MountKind } from './mounts.js';
import { askMount, deleteMount, loadMounts, saveMount } from './mounts.js';

export { FilesAdmin };

/** The app's administration: a workspace's mount points, to add, to check, to change and to take away. */
class FilesAdmin extends LitElement {
  static override properties = {
    host: { attribute: false },
  };

  static override styles = css`
    :host {
      display: block;
    }

    ui-page-header {
      margin-block-end: 1rem;
    }
  `;

  /** Set by the shell before the element is connected. */
  declare host: AppHost | null;

  readonly #dialogs = new DialogsController(this);
  readonly #toasts = new ToastsController(this);

  readonly #table: TableController<Mount> = createDataTableController<Mount>({
    source: async () => {
      const rows = this.host ? await loadMounts(this.host) : [];

      return { rows, total: rows.length };
    },
    rowKey: 'id',
    columns: [
      { key: 'name' },
      { key: 'kind', width: '8em', render: ({ kind }) => kindLabels[kind] },
      { key: 'url', header: 'Address or folder', width: 3 },
    ],
    actions: [
      singleRowAction<Mount>('check', (mount) => this.#check(mount), { label: 'Check' }),
      singleRowAction<Mount>('edit', (mount) => this.#edit(mount), { label: 'Edit', default: true }),
      singleRowAction<Mount>('delete', (mount) => this.#delete(mount), { label: 'Delete', danger: true }),
    ],
    empty: 'No mount points yet. The workspace\'s own files are always there.',
  });

  constructor() {
    super();

    this.host = null;
  }

  override render() {
    return html`
      <ui-page-header
        heading="Mount points"
        subheading="Storages outside the workspace's own, each a top folder of Files."
      >
        <ui-button slot="actions" type="button" variant="primary" @click=${() => this.#edit(null)}>
          New mount point
        </ui-button>
      </ui-page-header>

      <ui-data-table .controller=${this.#table} footer="none"></ui-data-table>
    `;
  }

  /** Asks for a mount point's settings: of a new one (`mount` null), or of one to change. */
  async #edit(mount: Mount | null) {
    const { host } = this;

    if (!host) {
      return;
    }

    const field = (tag: 'ui-text-field' | 'ui-password-field' | 'ui-select-field', props: Record<string, unknown>) =>
      Object.assign(document.createElement(tag), props);

    const name = field('ui-text-field', { label: 'Name', description: 'Of its folder in Files', required: true });
    const kind = field('ui-select-field', {
      label: 'Kind',
      required: true,
      options: Object.entries(kindLabels).map(([value, label]) => ({ value, label })),
    });
    const url = field('ui-text-field', { required: true });
    const username = field('ui-text-field', { label: 'User' });
    const password = field('ui-password-field', {
      label: 'Password',
      description: mount ? 'Empty: as it is' : '',
    });
    const content = document.createElement('div');

    // A storage folder has no address and nobody to sign in as.
    const showKind = () => {
      const storage = kind.value === 'supabase';

      Object.assign(url, {
        label: storage ? 'Folder' : 'Address',
        description: storage ? 'Its name in the storage: letters, digits, "-" and "_"' : 'The WebDAV folder\'s URL',
        placeholder: storage ? 'contracts' : 'https://example.com/dav/contracts',
      });
      username.hidden = storage;
      password.hidden = storage;
    };

    name.value = mount?.name ?? '';
    kind.value = mount?.kind ?? 'webdav';
    kind.addEventListener('change', showKind);
    showKind();
    url.value = mount?.url ?? '';
    username.value = mount?.username ?? '';
    content.style.cssText = 'display: grid; gap: 1em; min-width: 24em';
    content.append(name, kind, url, username, password);

    const answer = await this.#dialogs.form({
      title: mount ? `Mount point "${mount.name}"` : 'New mount point',
      content,
      buttons: { confirm: mount ? 'Save' : 'Add' },
    });

    if (answer.canceled) {
      return;
    }

    const storage = kind.value === 'supabase';

    await this.#run(() =>
      saveMount(host, mount?.id ?? null, {
        name: name.value.trim(),
        kind: storage ? 'supabase' : 'webdav',
        url: url.value.trim(),
        username: storage ? '' : username.value.trim(),
        password: storage ? '' : mount && password.value === '' ? null : password.value,
      })
    );
  }

  /** Whether the storage answers with the mount's settings. */
  async #check(mount: Mount) {
    if (!this.host) {
      return;
    }

    try {
      const entries = (await askMount(this.host, mount, 'list', '/')) as readonly unknown[];

      this.#toasts.success(`"${mount.name}" answers: ${entries.length} entries at its top.`);
    } catch (error) {
      void this.#dialogs.error({ title: `"${mount.name}" does not work`, content: messageOf(error) });
    }
  }

  async #delete(mount: Mount) {
    const { host } = this;

    const answer = await this.#dialogs.confirm({
      critical: true,
      content: `Take the mount point "${mount.name}" away? Its files stay where they are stored.`,
      buttons: { confirm: 'Take away' },
    });

    if (host && !answer.canceled) {
      await this.#run(() => deleteMount(host, mount.id));
    }
  }

  async #run(change: () => Promise<void>) {
    try {
      await change();
      await this.#table.reload();
    } catch (error) {
      void this.#dialogs.error({ content: messageOf(error) });
    }
  }
}

const kindLabels = { webdav: 'WebDAV', supabase: 'Storage folder' } as const satisfies Record<MountKind, string>;

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

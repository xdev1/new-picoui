import { css, html, LitElement } from 'lit';

import type { TableController } from 'picoui';
import {
  createDataTableController,
  DialogsController,
  generalAction,
  multiRowAction,
  singleRowAction,
  ToastsController,
} from 'picoui';
import 'picoui/data-table';
import 'picoui/page-header';
import 'picoui/password-field';
import 'picoui/select-field';
import 'picoui/text-field';

import type { AppHost } from '../../src/main/apps.js';
import type { Mount, MountKind } from './mounts.js';
import { mountsOf } from './ports.js';

export { FilesAdmin };

// A line icon as a CSS image, from the content of its SVG (24 by 24).
const icon = (path: string) =>
  `url("data:image/svg+xml,${
    encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="black" stroke-width="1.75" '
        + `stroke-linecap="round" stroke-linejoin="round">${path}</svg>`,
    )
  }")`;

const addIcon = icon('<path d="M12 5v14M5 12h14"/>');
const checkIcon = icon('<path d="M3 12a9 9 0 1 0 18 0a9 9 0 0 0-18 0M9 12l2 2 4-4"/>');
const editIcon = icon('<path d="M4 20h4L18.5 9.5a2.8 2.8 0 0 0-4-4L4 16v4M13.5 6.5l4 4"/>');
const trashIcon = icon('<path d="M4 7h16M10 11v6M14 11v6M5 7l1 12a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/>');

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
      const rows = this.host ? await (await mountsOf(this.host)).list() : [];

      return { rows, total: rows.length };
    },
    rowKey: 'id',
    columns: [
      { key: 'name' },
      { key: 'kind', width: '8em', render: ({ kind }) => kindLabels[kind] },
      { key: 'url', header: 'Address or folder', width: 3 },
    ],
    actions: [
      generalAction('new', () => void this.#edit(null), {
        label: 'New mount point',
        icon: addIcon,
        variant: 'primary',
      }),
      singleRowAction<Mount>('check', (mount) => this.#check(mount), { label: 'Check', icon: checkIcon }),
      singleRowAction<Mount>('edit', (mount) => this.#edit(mount), { label: 'Edit', icon: editIcon, default: true }),
      singleRowAction<Mount>('delete', (mount) => this.#delete([mount]), {
        label: 'Delete',
        icon: trashIcon,
        danger: true,
        contextMenu: false,
      }),
      multiRowAction<Mount>('delete-chosen', (mounts) => this.#delete(mounts), {
        label: 'Delete',
        icon: trashIcon,
        danger: true,
      }),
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
      ></ui-page-header>

      <ui-data-table .controller=${this.#table} footer="none" row-action-look="icon"></ui-data-table>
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
    kind.value = mount?.kind ?? 'supabase';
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

    await this.#run(async () =>
      (await mountsOf(host)).save(mount?.id ?? null, {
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
      const entries = (await (await mountsOf(this.host)).ask(mount, 'list', '/')) as readonly unknown[];

      this.#toasts.success(`"${mount.name}" answers: ${entries.length} entries at its top.`);
    } catch (error) {
      void this.#dialogs.error({ title: `"${mount.name}" does not work`, content: messageOf(error) });
    }
  }

  async #delete(mounts: readonly Mount[]) {
    const { host } = this;
    const what = mounts.length === 1 ? `the mount point "${mounts[0]?.name}"` : `${mounts.length} mount points`;

    const answer = await this.#dialogs.confirm({
      critical: true,
      content: `Take ${what} away? ${mounts.length === 1 ? 'Its' : 'Their'} files stay where they are stored.`,
      buttons: { confirm: 'Take away' },
    });

    if (host && !answer.canceled) {
      await this.#run(async () => {
        for (const mount of mounts) {
          await (await mountsOf(host)).remove(mount.id);
        }
      });
    }
  }

  async #run(change: () => Promise<void>) {
    try {
      await change();
      this.#table.clearRowSelection();
      await this.#table.reload();
    } catch (error) {
      void this.#dialogs.error({ content: messageOf(error) });
    }
  }
}

const kindLabels = { supabase: 'Storage folder', webdav: 'WebDAV' } as const satisfies Record<MountKind, string>;

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

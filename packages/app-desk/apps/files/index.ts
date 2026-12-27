import { css, html, LitElement, nothing, render as renderInto } from 'lit';

import type {
  AppFrameNavigateDetail,
  SplitPanelElement,
  TableActions,
  TableColumn,
  TableController,
  TreeViewNode,
  UploadParams,
} from 'picoui';
import {
  createDataTableController,
  DialogsController,
  generalAction,
  localPage,
  multiRowAction,
  selectFilter,
  singleRowAction,
  ToastsController,
} from 'picoui';

import 'picoui/app-frame';
import 'picoui/button';
import 'picoui/data-table';
import 'picoui/description-list';
import 'picoui/file-upload';
import 'picoui/page-header';
import 'picoui/split-panel';
import 'picoui/status-view';
import 'picoui/tooltip';
import 'picoui/tree-view';

import type { AppAction, AppHost, AppManifest } from '../../src/main/apps.js';
import { FilesAdmin } from './admin.js';
import type { ArchiveFormat, ArchiveItem } from './archive.js';
import { archiveFormats, archiveOf } from './archive.js';
import { cards } from './cards.js';
import { icons } from './icons.js';
import type { Mount, MountEntry, MountOp, MountOptions } from './mounts.js';
import { locationOf, mountPlaceOf } from './mounts.js';
import type { FileRecord, Folder } from './ports.js';
import { filesOf, mountsOf } from './ports.js';

export { actions, cards, FilesAdmin as admin, FilesApp as element, manifest };

/** Where files are uploaded: the workspace's own files. */
const UPLOAD_PATH = 'workspace';

/** What a user may start in Files from the workspace's start page and the search. */
const actions: readonly AppAction[] = [{ id: 'upload', label: 'Upload files', icon: icons.upload, path: UPLOAD_PATH }];

const manifest: AppManifest = {
  id: 'files',
  name: 'Files',
  description: 'Folders and files that the members of a workspace share.',
  icon: icons.app,
};

/** The tree's node for the workspace's own files that are in no folder. */
const TOP = 'top';
/** The open "folder" above the storages: the table lists them. */
const ROOT = 'storages';
/** How many files "Recent" lists. */
const RECENT_COUNT = 50;

// Where the width of the tree is kept, on this device.
const TREE_WIDTH_KEY = 'app-desk-files-tree-width';

const STORAGES_LEAD = 'The storages where the folders and files are kept. A double click opens one.';

const FOLDER_LEAD = 'What is in this folder. A double click opens a folder and downloads a file.';

/** The app's modules. */
const views = [
  { id: 'files', label: 'Files', icon: icons.files, lead: '' },
  { id: 'recent', label: 'Recent', icon: icons.recent, lead: 'The files added last, wherever they are.' },
  { id: 'favorites', label: 'Favorites', icon: icons.favorites, lead: 'The files and folders you marked.' },
  { id: 'trash', label: 'Trash', icon: icons.trash, lead: 'What was deleted, to restore or to delete for good.' },
] as const;

type View = (typeof views)[number]['id'];

/** What a file is, by its type or the end of its name: its icon, and the filter "Kind". */
const categories = {
  storage: { label: 'Storage', icon: icons.storage },
  folder: { label: 'Folder', icon: icons.folder },
  image: { label: 'Image', icon: icons.image },
  document: { label: 'Document', icon: icons.document },
  media: { label: 'Audio or video', icon: icons.media },
  archive: { label: 'Archive', icon: icons.archive },
  other: { label: 'File', icon: icons.file },
} as const;

type Category = keyof typeof categories;

/** A menu of the table's actions. */
type ActionMenuOf = Extract<TableActions<Entry>[number], { type: 'menu' }>;

/**
 * A row of a table: a folder or a file. In the workspace's own storage its id is its folder's or file's,
 * in a mount its place there (`locationOf`).
 */
type Entry = {
  id: string;
  /** A storage: the workspace's own, or a mount point, in the list of them. */
  kind: 'storage' | 'folder' | 'file';
  name: string;
  size: number;
  type: string;
  /** The folder it is in: its id, `''` for none, or a place in a mount. */
  folder: string;
  /** The name of who added it; `''` in a mount, whose storage does not say. */
  uploaded_by: string;
  /** When it was added; in a mount, when it was changed last. */
  uploaded_at: string;
  /** When it was put into the trash; `''`: it is not there. */
  deleted_at: string;
  /** One of the user's favorites. */
  favorite: boolean;
};

/**
 * Files: a workspace's folders and files. Its modules: "Files" (the folders as a tree, the open folder's folders and
 * files in a table beside it; the tree's top folders are the workspace's own storage, then its mount points, whose
 * content the gateway lists as it is there), "Recent", "Favorites" and "Trash" (of the workspace's own storage).
 */
class FilesApp extends LitElement {
  static override properties = {
    host: { attribute: false },
    view: { state: true },
    folders: { state: true },
    mounts: { state: true },
    listings: { state: true },
    favorites: { state: true },
    folder: { state: true },
    unknown: { state: true },
    error: { state: true },
  };

  static override styles = css`
    :host {
      display: block;
      height: 100%;
    }

    /* Not the host: the shell's rule for an app's element comes before the app's own for its host. */
    ui-app-frame {
      height: 100%;
    }

    .icon {
      display: block;
      width: 1.25em;
      height: 1.25em;
      background: currentcolor;
      mask: center / contain no-repeat;
    }

    .page[hidden] {
      display: none;
    }

    .page {
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      container: files-page / inline-size;
    }

    .tree-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-block-end: 0.25rem;
      padding-inline-start: 0.4rem;
    }

    .tree-actions {
      display: flex;
      gap: 1px;
    }

    .caption {
      font-size: 0.75rem;
      font-weight: 600;
      text-transform: uppercase;
      opacity: 0.65;
    }

    /* The split panel's first pane, which scrolls; its divider is the line beside it. */
    .tree {
      box-sizing: border-box;
      min-height: 100%;
      padding: 0 1rem 1rem 0;
    }

    .content {
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
      box-sizing: border-box;
      min-width: 0;
      height: 100%;
      min-height: 0;
      padding: 0 0 1rem 1.25rem;
    }

    .page:not([data-view='files']) .content {
      padding-inline-start: 0;
    }

    ui-data-table {
      flex: 1 1 0;
      min-height: 0;
    }

    @container files-page (max-width: 44rem) {
      /* The split panel shows only the content there. */
      .content {
        padding-inline-start: 0;
      }
    }
  `;

  /** Set by the shell before the element is connected. */
  declare host: AppHost | null;
  /** The module shown. */
  declare view: View;
  /** Every folder of the tenant, also those in the trash. */
  declare folders: readonly Folder[];
  declare mounts: readonly Mount[];
  /** The folders of the mounts that were opened, by their place: the tree shows what the user has seen. */
  declare listings: ReadonlyMap<string, readonly MountEntry[]>;
  /** The ids of the user's favorite files and folders. */
  declare favorites: ReadonlySet<string>;
  /** The open folder: its id, `''` for what is in no folder, or a place in a mount (`locationOf`). */
  declare folder: string;
  /** The route's path names nothing the app has. */
  declare unknown: boolean;
  declare error: string;

  readonly #dialogs = new DialogsController(this);
  readonly #toasts = new ToastsController(this);

  /** A table per module: each has its columns, its actions and its sort. */
  /** Whether the folders were loaded once: only then a path is known to lead nowhere. */
  #loaded = false;
  #endRoute: (() => void) | undefined;

  /**
   * Whether the tree is not shown (a narrow page: the split panel shows its content alone): its buttons are then
   * the table's. Before the tables, whose actions ask it.
   */
  #treeless = false;

  readonly #tables: Readonly<Record<View, TableController<Entry>>> = {
    files: this.#tableOf('files'),
    recent: this.#tableOf('recent'),
    favorites: this.#tableOf('favorites'),
    trash: this.#tableOf('trash'),
  };

  constructor() {
    super();

    this.host = null;
    this.view = 'files';
    this.folders = [];
    this.mounts = [];
    this.listings = new Map();
    this.favorites = new Set();
    this.folder = ROOT;
    this.unknown = false;
    this.error = '';

    // The tables were made before the open folder was known.
    this.#tables.files.update({ actions: this.#actionsOf('files') });
  }

  override connectedCallback() {
    super.connectedCallback();
    this.#endRoute = this.host?.route.onChange(this.#followRoute);
    this.#followRoute();
    void this.#run(() => this.#loadFolders());
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    this.#endRoute?.();
    this.#endRoute = undefined;
  }

  get #place() {
    if (!this.host) {
      throw new Error('The app has no host.');
    }

    return this.host;
  }

  /** The workspace's own storage, on the backend the app runs on. */
  #files() {
    return filesOf(this.#place);
  }

  /** The tenant's mount points, on the backend the app runs on. */
  #mounts() {
    return mountsOf(this.#place);
  }

  // The place (the module, the open folder) is the app's state, and the route follows it: whatever changes the
  // place needs to know nothing of paths.
  override willUpdate(changed: Map<string, unknown>) {
    const route = this.host?.route;

    // A path that led nowhere says so until the user goes elsewhere.
    if (this.unknown && !changed.has('unknown') && (changed.has('view') || changed.has('folder'))) {
      this.unknown = false;
    }

    if (route && !this.unknown) {
      route.navigate(this.#routePath());
    }
  }

  /**
   * The place as the app's part of the URL: `''` (the storages), `workspace` (the top of the workspace's own),
   * `folder/<id>`, `mount/<mount's id>/<the folder's path there>`, and a module (`recent`, `favorites`, `trash`).
   */
  #routePath(): string {
    if (this.view !== 'files') {
      return this.view;
    }

    const mount = mountPlaceOf(this.folder);

    if (mount) {
      return ['mount', mount.mountId, ...mount.path.split('/').filter(Boolean)].map(encodeURIComponent).join('/');
    }

    return this.folder === ROOT ? '' : this.folder === '' ? 'workspace' : `folder/${this.folder}`;
  }

  /** The route's path as the place; one that names nothing the app has is unknown, once the folders are there. */
  readonly #followRoute = () => {
    const path = this.host?.route.path ?? '';

    const [first = '', ...rest] = path.split('/').map(decodeURIComponent);
    const [id = ''] = rest;
    const view = rest.length === 0
      ? views.find((candidate) => candidate.id === first && first !== 'files')?.id
      : undefined;

    const folder = first === '' || view !== undefined
      ? ROOT
      : first === 'workspace' && rest.length === 0
      ? ''
      : first === 'folder' && rest.length === 1 && (!this.#loaded || this.#live().has(id))
      ? id
      : first === 'mount' && id !== '' && (!this.#loaded || this.mounts.some((mount) => mount.id === id))
      ? locationOf(id, `/${rest.slice(1).join('/')}`)
      : undefined;

    if (view !== undefined) {
      this.view = view;
    } else {
      this.#show(folder ?? ROOT);
    }

    this.unknown = folder === undefined;
  };

  // One element for the app's life: its table and an open editor stay when the view changes.
  readonly #content = Object.assign(document.createElement('div'), { className: 'content' });

  // The tree's width, as the user left it on this device.
  #treeWidth = localStorage.getItem(TREE_WIDTH_KEY) ?? '15em';

  readonly #treeResized = (event: Event) => {
    const panel = event.target;

    // Not a field's `change` in a pane.
    if (panel instanceof HTMLElement && panel === event.currentTarget) {
      this.#treeWidth = panel.getAttribute('position') ?? this.#treeWidth;
      localStorage.setItem(TREE_WIDTH_KEY, this.#treeWidth);
    }
  };

  override render() {
    if (this.error) {
      return html`<ui-status-view kind="error" message=${this.error}></ui-status-view>`;
    }

    const view = views.find(({ id }) => id === this.view) ?? views[0];

    // The view's content: the same element in every view, in the split panel's second pane or alone.
    this.#content.slot = view.id === 'files' ? 'end' : '';

    renderInto(
      html`
        <ui-page-header
          heading=${view.id === 'files' ? this.#nameOf(this.folder) : view.label}
          subheading=${view.id !== 'files' ? view.lead : this.folder === ROOT ? STORAGES_LEAD : FOLDER_LEAD}
        ></ui-page-header>

        <ui-data-table
          .controller=${this.#tables[view.id]}
          searchable
          reloadable
          density="compact"
          row-action-look="icon"
          footer="none"
        ></ui-data-table>
      `,
      this.#content,
      { host: this },
    );

    return html`
      <ui-app-frame
        nav="rail"
        heading="Files"
        home-href=${`#folder:${ROOT}`}
        active=${view.id}
        .modules=${views.map(({ id, label, icon }) => ({ id, label, icon, href: `#view:${id}` }))}
        .crumbs=${this.#crumbs()}
        .back=${navigation.canGoBack ? {} : null}
        .forward=${navigation.canGoForward ? {} : null}
        @navigate=${this.#navigate}
        ?closable=${this.host?.close !== undefined}
        @close=${() => this.host?.close?.()}
      >
        <span slot="icon" class="icon" style=${`mask-image: ${icons.app}`}></span>

        ${this.unknown ? html`<ui-status-view kind="not-found"></ui-status-view>` : nothing}
        <div class="page" data-view=${view.id} ?hidden=${this.unknown}>
          ${
      view.id === 'files'
        ? html`
            <ui-split-panel
              exportparts="divider: desk-sidebar-line"
              position=${this.#treeWidth}
              min="10em"
              max="60%"
              single-below="44em"
              label="Resize the folders"
              @change=${this.#treeResized}
              @toggle=${this.#treeToggled}
            >
              <div class="tree" part="desk-sidebar" slot="start">
                <div class="tree-header">
                  <span class="caption">Folders</span>
                  <span class="tree-actions">
                  <ui-tooltip text="New folder">
                    <ui-button
                      type="button"
                      variant="subtle"
                      size="small"
                      aria-label="New folder"
                      ?disabled=${this.folder === ROOT}
                      @click=${() => void this.#addFolder()}
                    >
                      <span class="icon" style=${`mask-image: ${icons.newFolder}`}></span>
                    </ui-button>
                  </ui-tooltip>
                  <ui-tooltip text="Collapse all">
                    <ui-button
                      type="button"
                      variant="subtle"
                      size="small"
                      aria-label="Collapse all"
                      @click=${this.#collapse}
                    >
                      <span class="icon" style=${`mask-image: ${icons.collapseAll}`}></span>
                    </ui-button>
                  </ui-tooltip>
                  </span>
                </div>
                <ui-tree-view
                  label="Folders"
                  .nodes=${this.#nodes()}
                  selected=${this.folder === ROOT ? '' : this.folder || TOP}
                  @select=${(event: CustomEvent<{ id: string }>) =>
          this.#open(event.detail.id === TOP ? '' : event.detail.id)}
                ></ui-tree-view>
              </div>
              ${this.#content}
            </ui-split-panel>
          `
        : this.#content
    }
        </div>
      </ui-app-frame>
    `;
  }

  override firstUpdated() {
    const tree = this.renderRoot.querySelector('ui-tree-view');

    if (tree) {
      tree.expanded = [TOP];
    }

    this.#treeToggled();
  }

  readonly #treeToggled = () => {
    const treeless = this.renderRoot.querySelector<SplitPanelElement>('ui-split-panel')?.single ?? false;

    if (treeless !== this.#treeless) {
      this.#treeless = treeless;
      this.#tables.files.update({ actions: this.#actionsOf('files') });
    }
  };

  // The tables

  #tableOf(view: View): TableController<Entry> {
    const inTrash = view === 'trash';

    const name: TableColumn<Entry> = { key: 'name', width: 3, sortable: true, render: (entry) => nameOf(entry) };

    const kind: TableColumn<Entry> = {
      key: 'kind',
      width: '9em',
      sortable: true,
      hideable: true,
      render: (entry) => categories[categoryOf(entry)].label,
    };

    const size: TableColumn<Entry> = {
      key: 'size',
      width: '7em',
      align: 'end',
      sortable: true,
      render: (entry) => (entry.kind === 'file' ? sizeText(entry.size, this.host?.locale) : ''),
    };

    const place: TableColumn<Entry> = {
      key: 'folder',
      header: inTrash ? 'Was in' : 'In',
      width: 2,
      sortable: true,
      render: (entry) => this.#pathOf(entry.folder),
    };

    const addedBy: TableColumn<Entry> = { key: 'uploaded_by', header: 'Added by', width: 2, hideable: true };

    const date: TableColumn<Entry> = {
      key: inTrash ? 'deleted_at' : 'uploaded_at',
      header: inTrash ? 'Deleted' : 'Date',
      width: '11em',
      sortable: true,
      render: (entry) => this.#dateOf(inTrash ? entry.deleted_at : entry.uploaded_at),
    };

    const columns: Readonly<Record<View, readonly TableColumn<Entry>[]>> = {
      files: [name, kind, size, addedBy, date],
      recent: [name, place, size, addedBy, date],
      favorites: [name, place, kind, size, date],
      trash: [name, place, kind, size, date],
    };

    const empty: Readonly<Record<View, string>> = {
      files: 'This folder is empty. Create a folder or upload files.',
      recent: 'No files yet.',
      favorites: 'No favorites yet. Mark a file or a folder with its star.',
      trash: 'The trash is empty.',
    };

    return createDataTableController<Entry>({
      source: async (query) => {
        const rows = await this.#loadEntries(view);

        return localPage(rows, query, {
          search: ['name', 'uploaded_by'],
          filters: { kind: (entry, value) => !value || categoryOf(entry) === value },
          sortValue: {
            // The folders before the files, the workspace's own storage before the mount points.
            name: (entry) => `${entry.kind === 'file' ? 2 : entry.id === TOP ? 0 : 1}${entry.name.toLowerCase()}`,
            kind: (entry) => categories[categoryOf(entry)].label,
            folder: (entry) => this.#pathOf(entry.folder).toLowerCase(),
          },
        });
      },
      rowKey: 'id',
      columns: columns[view],
      filters: {
        kind: {
          label: 'Kind',
          filter: selectFilter({
            options: Object.entries(categories).map(([value, { label }]) => ({ value, label })),
          }),
        },
      },
      defaultSort: view === 'recent'
        ? { key: 'uploaded_at', direction: 'desc' }
        : inTrash
        ? { key: 'deleted_at', direction: 'desc' }
        : { key: 'name', direction: 'asc' },
      renderDetail: (entry) => (entry.kind === 'file' ? this.#detailOf(entry) : null),
      actions: this.#actionsOf(view),
      empty: empty[view],
    });
  }

  #actionsOf(view: View): TableActions<Entry> {
    const own = (entry: Entry) => entry.kind !== 'storage' && mountPlaceOf(entry.id) === null;
    const inStorage = (entry: Entry) => entry.kind !== 'storage';

    const open = singleRowAction<Entry>('open', (entry) => this.#show(entry.id === TOP ? '' : entry.id), {
      label: 'Open',
      icon: icons.open,
      default: true,
      visible: (entry) => entry.kind !== 'file',
    });

    // What other installed apps do with a file (an editor): the shell knows them, this app does not.
    const openers = (this.host?.fileHandlers() ?? []).map((opener, index) =>
      singleRowAction<Entry>(`open-with-${opener.app}-${index}`, (entry) => opener.open(entry.id), {
        label: opener.label,
        icon: opener.icon || icons.open,
        visible: (entry) => entry.kind === 'file' && own(entry) && opener.opens(entry.name),
      })
    );

    const favorite = singleRowAction<Entry>('favorite', (entry) => this.#setFavorite([entry], true), {
      label: 'Add to favorites',
      icon: icons.favorite,
      visible: (entry) => own(entry) && !entry.favorite,
    });

    const unfavorite = singleRowAction<Entry>('unfavorite', (entry) => this.#setFavorite([entry], false), {
      label: 'Remove from favorites',
      icon: icons.unfavorite,
      visible: (entry) => entry.favorite,
    });

    const showInFolder = singleRowAction<Entry>('show', (entry) => this.#show(entry.folder), {
      label: 'Show in its folder',
      icon: icons.show,
      // For the one chosen row, in the toolbar.
      show: 'toolbar',
    });

    // One menu for every way to download: a file as it is, or an archive of the entries, a folder with all
    // that is in it.
    const formats = ['zip', 'tar', 'tar.gz'] as const;
    const isFile = (entry: Entry) => entry.kind === 'file';

    // A row's. Not in the context menu, which has the chosen rows' menu, with the same entries.
    const download: ActionMenuOf = {
      type: 'menu',
      key: 'download',
      icon: icons.download,
      tip: 'Download',
      chevron: false,
      actions: [
        singleRowAction<Entry>('download-file', (entry) => this.#download([entry]), {
          label: 'File as it is',
          icon: icons.file,
          default: true,
          visible: isFile,
          contextMenu: false,
        }),
        ...formats.map((format) =>
          singleRowAction<Entry>(`download-${format}`, (entry) => this.#downloadAs([entry], format), {
            label: `As ${archiveFormats[format].extension}`,
            icon: icons.archive,
            contextMenu: false,
          })
        ),
        singleRowAction<Entry>('download-gz', (entry) => this.#downloadAs([entry], 'gz'), {
          label: `As ${archiveFormats.gz.extension}`,
          icon: icons.archive,
          visible: isFile,
          contextMenu: false,
        }),
      ],
    };

    // The chosen rows', in the toolbar.
    const downloadAll: ActionMenuOf = {
      type: 'menu',
      key: 'download-chosen',
      icon: icons.download,
      tip: 'Download',
      chevron: false,
      actions: [
        multiRowAction<Entry>('download-files', (entries) => this.#download(entries), {
          label: 'Files as they are',
          icon: icons.file,
        }),
        ...([...formats, 'gz'] as const).map((format) =>
          multiRowAction<Entry>(`download-chosen-${format}`, (entries) => this.#downloadAs(entries, format), {
            label: `As ${archiveFormats[format].extension}`,
            icon: icons.archive,
          })
        ),
      ],
    };

    const more = (actions: ActionMenuOf['actions']): ActionMenuOf => ({
      type: 'menu',
      key: 'more',
      icon: icons.more,
      tip: 'More',
      chevron: false,
      actions,
    });

    const deleteAll = multiRowAction<Entry>('delete-chosen', (entries) => this.#delete(entries), {
      label: 'Delete',
      icon: icons.delete,
      danger: true,
    });

    const remove = singleRowAction<Entry>('delete', (entry) => this.#delete([entry]), {
      label: 'Delete',
      icon: icons.delete,
      danger: true,
      visible: inStorage,
      // The context menu has the chosen rows' "Delete".
      contextMenu: false,
    });

    const actions: Readonly<Record<View, TableActions<Entry>>> = {
      files: [
        // Not above the storages: a folder is in one.
        ...(this.folder === ROOT
          ? []
          : [
            // To the folder this one is in; from a storage's top to the storages.
            generalAction('up', () => this.#show(this.#steps(this.folder).at(-2)?.folder ?? ROOT), {
              icon: icons.up,
              tip: 'Up',
              pinned: true,
            }),
            generalAction('upload', () => this.#uploadFiles(), {
              label: 'Upload',
              icon: icons.upload,
              variant: 'primary',
            }),
            // The tree's own button, where the tree is not shown.
            ...(this.#treeless
              ? [
                generalAction('new-folder', () => this.#addFolder(), {
                  label: 'New folder',
                  icon: icons.newFolder,
                }),
              ]
              : []),
          ]),
        open,
        ...openers,
        download,
        favorite,
        unfavorite,
        more([
          singleRowAction<Entry>('rename', (entry) => this.#rename(entry), {
            label: 'Rename',
            icon: icons.rename,
            visible: inStorage,
          }),
          singleRowAction<Entry>('move', (entry) => this.#move([entry]), {
            label: 'Move',
            icon: icons.move,
            visible: own,
            contextMenu: false,
          }),
          remove,
        ]),
        downloadAll,
        multiRowAction<Entry>('move-chosen', (entries) => this.#move(entries), {
          label: 'Move',
          icon: icons.move,
        }),
        { type: 'separator' },
        deleteAll,
      ],
      recent: [
        ...openers,
        download,
        favorite,
        unfavorite,
        showInFolder,
        remove,
        downloadAll,
        deleteAll,
      ],
      favorites: [
        open,
        ...openers,
        download,
        unfavorite,
        showInFolder,
        downloadAll,
        multiRowAction<Entry>('unfavorite-chosen', (entries) => this.#setFavorite(entries, false), {
          label: 'Remove from favorites',
          icon: icons.unfavorite,
        }),
      ],
      trash: [
        generalAction('empty', () => this.#emptyTrash(), { label: 'Empty trash', icon: icons.delete, danger: true }),
        singleRowAction<Entry>('restore', (entry) => this.#restore([entry]), {
          label: 'Restore',
          icon: icons.restore,
          default: true,
        }),
        singleRowAction<Entry>('purge', (entry) => this.#purge([entry]), {
          label: 'Delete for good',
          icon: icons.delete,
          danger: true,
        }),
        multiRowAction<Entry>('restore-chosen', (entries) => this.#restore(entries), {
          label: 'Restore',
          icon: icons.restore,
        }),
        multiRowAction<Entry>('purge-chosen', (entries) => this.#purge(entries), {
          label: 'Delete for good',
          icon: icons.delete,
          danger: true,
        }),
      ],
    };

    return actions[view];
  }

  /** A file's details: what its row has no room for. */
  #detailOf(entry: Entry): Node {
    const list = document.createElement('ui-description-list');

    const facts: readonly (readonly [string, string])[] = [
      ['Name', entry.name],
      ['Type', entry.type || 'Unknown'],
      ['Size', `${sizeText(entry.size, this.host?.locale)} (${entry.size.toLocaleString(this.host?.locale)} bytes)`],
      ['In', this.#pathOf(entry.folder)],
      ...(entry.uploaded_by ? [['Added by', entry.uploaded_by] as const] : []),
      [mountPlaceOf(entry.id) ? 'Changed' : 'Added', this.#dateOf(entry.uploaded_at)],
      ...(entry.deleted_at ? [['Deleted', this.#dateOf(entry.deleted_at)] as const] : []),
    ];

    list.style.cssText = 'display: block; padding: 0.75em 0';

    list.append(
      ...facts.map(([label, value]) =>
        Object.assign(document.createElement('ui-description-list-item'), { label, textContent: value })
      ),
    );

    return list;
  }

  #dateOf(time: string): string {
    return time === '' ? '' : new Date(time).toLocaleString(this.host?.locale, {
      dateStyle: 'medium',
      timeStyle: 'short',
      timeZone: this.host?.timeZone,
    });
  }

  // The folders

  /** The ids of the folders that are not in the trash, neither themselves nor in a folder that is. */
  #live(): Set<string> {
    const live = new Set<string>();

    const collect = (parent: string | null) => {
      for (const folder of this.folders) {
        if (folder.parent === parent && folder.deleted_at === null) {
          live.add(folder.id);
          collect(folder.id);
        }
      }
    };

    collect(null);

    return live;
  }

  /** Collapses the tree but the path to the open folder, which the tree keeps open. */
  #collapse() {
    const tree = this.renderRoot.querySelector('ui-tree-view');

    if (tree) {
      tree.expanded = [];
    }
  }

  /** The tree: the workspace's own folders, then each mount with those of its folders that were listed. */
  #nodes(): TreeViewNode[] {
    const below = (mountId: string, path: string): TreeViewNode[] =>
      (this.listings.get(locationOf(mountId, path)) ?? [])
        .filter((entry) => entry.kind === 'folder')
        .map((entry) => {
          const folder = joined(path, entry.name);

          return {
            id: locationOf(mountId, folder),
            label: entry.name,
            icon: icons.files,
            children: below(mountId, folder),
          };
        });

    return [
      ...this.#ownNodes(),
      ...this.mounts.map(({ id, name }) => ({
        id: locationOf(id, '/'),
        label: name,
        icon: icons.storage,
        children: below(id, '/'),
      })),
    ];
  }

  /** The tree of the workspace's own folders, without some folders and what is in them (`without`). */
  #ownNodes(without: readonly string[] = []): TreeViewNode[] {
    const below = (parent: string | null): TreeViewNode[] =>
      this.folders
        .filter((folder) => folder.parent === parent && folder.deleted_at === null && !without.includes(folder.id))
        .map((folder) => ({ id: folder.id, label: folder.name, icon: icons.files, children: below(folder.id) }));

    return [{ id: TOP, label: 'Workspace', icon: icons.storage, children: below(null) }];
  }

  /** The ids of a folder and of every folder in it, also those in the trash. */
  #subtreeOf(id: string): string[] {
    return [
      id,
      ...this.folders.filter((folder) => folder.parent === id).flatMap((folder) => this.#subtreeOf(folder.id)),
    ];
  }

  /** The folders from the top down to a folder of the workspace's own storage. */
  #ancestorsOf(id: string): Folder[] {
    const folder = this.folders.find((candidate) => candidate.id === id);

    return folder ? [...(folder.parent ? this.#ancestorsOf(folder.parent) : []), folder] : [];
  }

  /** A folder's name; the top folders': the storage's. */
  #nameOf(folder: string): string {
    if (folder === ROOT) {
      return 'Storages';
    }

    const mount = mountPlaceOf(folder);

    if (mount) {
      return mount.path === '/'
        ? (this.mounts.find(({ id }) => id === mount.mountId)?.name ?? 'Mount point')
        : (mount.path.split('/').at(-1) ?? '');
    }

    return this.folders.find(({ id }) => id === folder)?.name ?? 'Workspace';
  }

  /** Where a folder is, in words: "Workspace / Projects / 2026". */
  #pathOf(folder: string): string {
    return this.#steps(folder).map(({ label }) => label).join(' / ');
  }

  /** The folders from a storage's top down to a folder, each with its place. */
  #steps(folder: string): { label: string; folder: string }[] {
    if (folder === ROOT) {
      return [];
    }

    const mount = mountPlaceOf(folder);

    if (mount) {
      const names = mount.path.split('/').filter(Boolean);

      return [
        { label: this.#nameOf(locationOf(mount.mountId, '/')), folder: locationOf(mount.mountId, '/') },
        ...names.map((label, index) => ({
          label,
          folder: locationOf(mount.mountId, `/${names.slice(0, index + 1).join('/')}`),
        })),
      ];
    }

    return [
      { label: 'Workspace', folder: '' },
      ...this.#ancestorsOf(folder).map(({ id, name }) => ({ label: name, folder: id })),
    ];
  }

  /** The frame's breadcrumb: the open folder's path, else the module. */
  #crumbs() {
    if (this.view !== 'files') {
      return [{ label: views.find(({ id }) => id === this.view)?.label ?? '' }];
    }

    const steps = this.#steps(this.folder);

    return steps.map(({ label, folder }, index) =>
      index === steps.length - 1 ? { label } : { label, href: `#folder:${folder}` }
    );
  }

  /** The frame's modules, its crumbs and "Home": the app's own places. */
  #navigate(event: CustomEvent<AppFrameNavigateDetail>) {
    const { href } = event.detail;

    event.preventDefault();
    event.stopPropagation();

    if (href.startsWith('#folder:')) {
      this.#show(href.slice('#folder:'.length));
    } else if (href.startsWith('#view:')) {
      const view = views.find(({ id }) => id === href.slice('#view:'.length))?.id ?? 'files';

      // "Files" leads to the storages, also from a folder.
      if (view === 'files') {
        this.#show(ROOT);
      } else {
        this.view = view;
      }
    }
  }

  /** Shows a folder in the module "Files". */
  #show(folder: string) {
    this.view = 'files';
    this.#open(folder);
  }

  #open(folder: string) {
    // The tree says so again when its nodes change, which a mount's listing does.
    if (folder === this.folder) {
      return;
    }

    this.folder = folder;
    this.#tables.files.update({ actions: this.#actionsOf('files') });
    this.#tables.files.reload();
  }

  // Loading

  async #loadFolders() {
    const [files, mountPoints] = await Promise.all([this.#files(), this.#mounts()]);
    const [folders, favorites, mounts] = await Promise.all([files.folders(), files.favorites(), mountPoints.list()]);

    this.folders = folders;
    this.mounts = mounts;
    this.favorites = new Set(favorites);

    // The path the app was opened with, now that it is known what there is.
    if (!this.#loaded) {
      this.#loaded = true;
      this.#followRoute();
    }

    const mount = mountPlaceOf(this.folder);

    // The open folder was deleted, or its mount taken away, by this user or another member.
    if (
      mount
        ? !mounts.some(({ id }) => id === mount.mountId)
        : this.folder && this.folder !== ROOT && !this.#live().has(this.folder)
    ) {
      this.#open(ROOT);
    }
  }

  /** What is in a folder: of the workspace's own storage (its id, `''` for its top), or of a mount (its place). */
  async #entriesIn(folder: string): Promise<Entry[]> {
    const mount = mountPlaceOf(folder);

    if (mount) {
      return await this.#loadMountEntries(mount.mountId, mount.path);
    }

    const live = this.#live();
    const rows = await (await this.#files()).filesIn(folder || null);

    return [
      ...this.folders.filter(({ id, parent }) => (parent ?? '') === folder && live.has(id)).map((row) =>
        this.#folderEntry(row)
      ),
      ...rows.map((file) => this.#fileEntry(file)),
    ];
  }

  async #loadEntries(view: View): Promise<Entry[]> {
    if (!this.host) {
      return [];
    }

    if (view === 'files' && this.folder === ROOT) {
      return [
        this.#storageEntry(TOP, 'Workspace'),
        ...this.mounts.map(({ id, name }) => this.#storageEntry(locationOf(id, '/'), name)),
      ];
    }

    if (view === 'files') {
      return await this.#entriesIn(this.folder);
    }

    const files = await this.#files();
    const live = this.#live();
    const isLive = (file: FileRecord) => file.folder === null || live.has(file.folder);

    if (view === 'recent') {
      const rows = await files.recentFiles(RECENT_COUNT);

      return rows.filter(isLive).map((file) => this.#fileEntry(file));
    }

    if (view === 'favorites') {
      const rows = await files.filesOf([...this.favorites]);

      return [
        ...this.folders.filter(({ id }) => this.favorites.has(id) && live.has(id)).map((folder) =>
          this.#folderEntry(folder)
        ),
        ...rows.filter(isLive).map((file) => this.#fileEntry(file)),
      ];
    }

    const rows = await files.deletedFiles();

    return [
      ...this.folders.filter(({ deleted_at }) => deleted_at !== null).map((folder) => this.#folderEntry(folder)),
      ...rows.map((file) => this.#fileEntry(file)),
    ];
  }

  #storageEntry(id: string, name: string): Entry {
    return {
      id,
      kind: 'storage',
      name,
      size: 0,
      type: '',
      folder: ROOT,
      uploaded_by: '',
      uploaded_at: '',
      deleted_at: '',
      favorite: false,
    };
  }

  #folderEntry({ id, parent, name, deleted_at }: Folder): Entry {
    return {
      id,
      kind: 'folder',
      name,
      size: 0,
      type: '',
      folder: parent ?? '',
      uploaded_by: '',
      uploaded_at: '',
      deleted_at: deleted_at ?? '',
      favorite: this.favorites.has(id),
    };
  }

  #fileEntry({ uploader, folder, deleted_at, ...file }: FileRecord): Entry {
    return {
      ...file,
      kind: 'file',
      folder: folder ?? '',
      uploaded_by: uploader?.name ?? '',
      deleted_at: deleted_at ?? '',
      favorite: this.favorites.has(file.id),
    };
  }

  /** Asks a mount's storage (the mounts port's `ask`). */
  async #ask(mountId: string, op: MountOp, path: string, options?: MountOptions) {
    const mount = this.mounts.find(({ id }) => id === mountId);

    if (!mount) {
      throw new Error('The mount point is gone.');
    }

    return await (await this.#mounts()).ask(mount, op, path, options);
  }

  /** A mount's folder as its storage lists it; its folders show in the tree from then on. */
  async #loadMountEntries(mountId: string, path: string): Promise<Entry[]> {
    const entries = (await this.#ask(mountId, 'list', path)) as readonly MountEntry[];

    const location = locationOf(mountId, path);

    // Only a change renders the tree again.
    if (JSON.stringify(this.listings.get(location)) !== JSON.stringify(entries)) {
      this.listings = new Map(this.listings).set(location, entries);
    }

    return entries.map(({ name, kind, size, type, modified }) => ({
      id: locationOf(mountId, joined(path, name)),
      kind,
      name,
      size,
      type,
      folder: location,
      uploaded_by: '',
      uploaded_at: modified,
      deleted_at: '',
      favorite: false,
    }));
  }

  // The user's changes

  /**
   * The file upload in a drawer: each file is uploaded as soon as it is added, "Apply" keeps the uploaded files,
   * "Cancel" takes them away again. The upload's own validity blocks "Apply" while a file is unfinished or failed,
   * and while there is none.
   */
  async #uploadFiles() {
    const folder = this.folder;
    const uploaded: string[] = [];
    let discarded = false;

    const upload = Object.assign(document.createElement('ui-file-upload'), {
      name: 'files',
      multiple: true,
      previews: true,
      required: true,
      upload: async ({ file }: UploadParams) => {
        const place = await this.#store(folder, file);

        // One that finished after "Cancel" goes like the others.
        if (discarded) {
          await this.#discard([place]);
        } else {
          uploaded.push(place);
        }

        return place;
      },
    });

    const answer = await this.#dialogs.form({
      surface: 'drawer',
      title: `Upload to "${this.#nameOf(folder)}"`,
      content: upload,
      buttons: { confirm: 'Apply' },
    });

    if (answer.canceled) {
      discarded = true;
      // What the user removed from the list is taken away too: the list no longer has it.
      await this.#run(() => this.#discard(uploaded));
      this.#tables.files.reload();

      return;
    }

    const kept = new Set(upload.items.flatMap(({ result }) => (result === undefined ? [] : [result])));

    await this.#run(() => this.#discard(uploaded.filter((place) => !kept.has(place))));
    this.#tables.files.reload();
    this.#toasts.success(kept.size === 1 ? '1 file uploaded' : `${kept.size} files uploaded`);
  }

  /**
   * Stores a file in a folder and gives its place. The workspace's own storage: the file's id. A mount: the file
   * by its name, the place where it is there.
   */
  async #store(folder: string, file: File): Promise<string> {
    const host = this.#place;
    const mount = mountPlaceOf(folder);

    if (mount) {
      const path = joined(mount.path, file.name);

      await this.#ask(mount.mountId, 'upload', path, { body: file });

      return locationOf(mount.mountId, path);
    }

    const id = await (await this.#files()).addFile(folder || null, file);

    void host.events
      .publish('file-uploaded', { text: `uploaded "${file.name}"`, data: { file: id } })
      .catch((error: unknown) => console.error('The event could not be published.', error));

    return id;
  }

  /** Takes stored files away again, for good: what an upload that was not applied left. */
  async #discard(places: readonly string[]) {
    const own = places.filter((place) => mountPlaceOf(place) === null);

    for (const place of places) {
      const mount = mountPlaceOf(place);

      if (mount) {
        await this.#ask(mount.mountId, 'delete', mount.path);
      }
    }

    if (own.length > 0) {
      await (await this.#files()).removeFiles(own);
    }
  }

  /** Downloads the files among the entries, one after the other. */
  async #download(entries: readonly Entry[]) {
    const files = entries.filter(({ kind }) => kind === 'file');

    if (files.length === 0) {
      this.#toasts.info('Folders cannot be downloaded, only files.');

      return;
    }

    try {
      for (const entry of files) {
        saveAs(await this.#contentOf(entry), entry.name);
      }
    } catch (error) {
      void this.#dialogs.error({ content: messageOf(error) });
    }
  }

  /** A file's content, from the storage it is in. */
  async #contentOf(entry: Entry): Promise<Blob> {
    const mount = mountPlaceOf(entry.id);

    return mount
      ? ((await this.#ask(mount.mountId, 'download', mount.path)) as Blob)
      : await (await this.#files()).contentOf(entry.id);
  }

  /**
   * Downloads the entries as one archive: the files, and the folders (also a whole storage) with all that is in
   * them. Built in the browser's memory. `gz` is one file compressed, so only for one.
   */
  async #downloadAs(entries: readonly Entry[], format: ArchiveFormat) {
    const [first] = entries;

    if (!first || (format === 'gz' && (entries.length > 1 || first.kind !== 'file'))) {
      this.#toasts.info('Only a single file can be compressed as .gz.');

      return;
    }

    const progress = this.#toasts.loading('Preparing the download…');

    try {
      const items: ArchiveItem[] = [];

      const add = async (entry: Entry, folder: string) => {
        const path = `${folder}${entry.name}`;
        const modified = entry.uploaded_at ? new Date(entry.uploaded_at) : new Date();

        if (entry.kind === 'file') {
          items.push({ path, content: await this.#contentOf(entry), modified });

          return;
        }

        items.push({ path, content: null, modified });

        for (const inside of await this.#entriesIn(entry.id === TOP ? '' : entry.id)) {
          await add(inside, `${path}/`);
        }
      };

      for (const entry of entries) {
        await add(entry, '');
      }

      // Named after the one entry, else after where the entries are.
      const name = entries.length === 1 ? first.name : this.view === 'files' ? this.#nameOf(this.folder) : 'Files';

      saveAs(await archiveOf(items, format), `${name}${archiveFormats[format].extension}`);
      progress.dismiss();
    } catch (error) {
      progress.dismiss();
      void this.#dialogs.error({ content: messageOf(error) });
    }
  }

  async #setFavorite(entries: readonly Entry[], favorite: boolean) {
    await this.#change(async () => {
      const files = await this.#files();

      for (const entry of entries) {
        if (entry.kind !== 'storage') {
          await files.setFavorite(entry.kind, entry.id, favorite);
        }
      }
    });
  }

  async #addFolder() {
    const answer = await this.#dialogs.prompt({
      title: 'New folder',
      label: 'Name',
      required: true,
      buttons: { confirm: 'Create' },
    });

    if (answer.canceled) {
      return;
    }

    await this.#change(async () => {
      const mount = mountPlaceOf(this.folder);

      if (mount) {
        await this.#ask(mount.mountId, 'mkdir', joined(mount.path, answer.value.trim()));

        return;
      }

      await (await this.#files()).addFolder(this.folder || null, answer.value.trim());
    });
  }

  async #rename(entry: Entry) {
    const answer = await this.#dialogs.prompt({
      title: `Rename "${entry.name}"`,
      label: 'Name',
      value: entry.name,
      required: true,
      buttons: { confirm: 'Rename' },
    });

    if (!answer.canceled) {
      await this.#change(async () => {
        const mount = mountPlaceOf(entry.id);

        if (mount) {
          const folder = mount.path.slice(0, mount.path.lastIndexOf('/')) || '/';

          await this.#ask(mount.mountId, 'move', mount.path, {
            to: joined(folder, answer.value.trim()),
          });

          return;
        }

        if (entry.kind !== 'storage') {
          await (await this.#files()).rename(entry.kind, entry.id, answer.value.trim());
        }
      });
    }
  }

  /** Asks for the folder to move the entries to, in a tree; a folder cannot go into itself or a folder in it. */
  async #move(entries: readonly Entry[]) {
    if (entries.some(({ id, kind }) => kind === 'storage' || mountPlaceOf(id) !== null)) {
      this.#toasts.info('What is in a mount point cannot be moved to another folder.');

      return;
    }

    const tree = Object.assign(document.createElement('ui-tree-view'), {
      label: 'Folders',
      nodes: this.#ownNodes(entries.filter(({ kind }) => kind === 'folder').map(({ id }) => id)),
      selected: this.folder || TOP,
    });

    tree.expanded = [TOP, ...this.folders.map(({ id }) => id)];

    const answer = await this.#dialogs.form({
      title: entries.length === 1 ? `Move "${entries[0]?.name}"` : `Move ${entries.length} entries`,
      content: tree,
      buttons: { confirm: 'Move' },
    });

    if (answer.canceled) {
      return;
    }

    const target = tree.selected === TOP ? null : tree.selected;

    await this.#change(async () => {
      const files = await this.#files();

      for (const entry of entries) {
        if (entry.kind !== 'storage') {
          await files.move(entry.kind, entry.id, target);
        }
      }
    });
  }

  /** The workspace's own entries go into the trash, at once, with a way back; a mount has no trash. */
  async #delete(chosen: readonly Entry[]) {
    const entries = chosen.filter(({ kind }) => kind !== 'storage');

    if (entries.length === 0) {
      this.#toasts.info('A storage cannot be deleted here: the administration has the mount points.');

      return;
    }

    const inMount = entries.filter(({ id }) => mountPlaceOf(id) !== null);

    if (inMount.length > 0) {
      const answer = await this.#dialogs.confirm({
        critical: true,
        content: `Delete ${countOf(inMount)} for good? A mount point has no trash.`,
        buttons: { confirm: 'Delete' },
      });

      if (answer.canceled) {
        return;
      }
    }

    const own = entries.filter(({ id }) => mountPlaceOf(id) === null);

    const done = await this.#change(async () => {
      for (const entry of inMount) {
        const mount = mountPlaceOf(entry.id);

        if (mount) {
          await this.#ask(mount.mountId, 'delete', mount.path);
        }
      }

      await this.#setDeleted(own, true);
    });

    if (done && own.length > 0) {
      this.#toasts.info({
        message: `Moved ${countOf(own)} to the trash.`,
        actions: [{ label: 'Undo', onClick: () => void this.#restore(own, true) }],
      });
    }
  }

  /** Puts entries into the trash or takes them out; those of `toTop` also out of their folder. */
  async #setDeleted(entries: readonly Entry[], deleted: boolean, toTop: readonly Entry[] = []) {
    const files = await this.#files();

    for (const entry of entries) {
      if (entry.kind !== 'storage') {
        await files.setDeleted(entry.kind, entry.id, deleted, toTop.includes(entry));
      }
    }
  }

  /** Out of the trash, back into its folder; one whose folder is gone or in the trash goes to the top. */
  async #restore(entries: readonly Entry[], quiet = false) {
    const live = this.#live();
    const lost = entries.filter(({ folder }) => folder !== '' && !live.has(folder));

    const done = await this.#change(() => this.#setDeleted(entries, false, lost));

    if (done && !quiet) {
      this.#toasts.success(
        lost.length > 0
          ? `Restored ${countOf(entries)}; ${countOf(lost)} to the top of the workspace, as the folder is gone.`
          : `Restored ${countOf(entries)}.`,
      );
    }
  }

  async #emptyTrash() {
    const entries = await this.#loadEntries('trash');

    if (entries.length === 0) {
      this.#toasts.info('The trash is empty.');

      return;
    }

    await this.#purge(entries);
  }

  /** Deletes for good, folders with everything in them. */
  async #purge(entries: readonly Entry[]) {
    const answer = await this.#dialogs.confirm({
      critical: true,
      content: `Delete ${countOf(entries)} for good? Folders with everything in them. This cannot be undone.`,
      buttons: { confirm: 'Delete for good' },
    });

    if (answer.canceled) {
      return;
    }

    await this.#change(async () => {
      const files = await this.#files();

      for (const entry of entries) {
        // A folder that went with one before it is gone already.
        if (entry.kind === 'folder') {
          await files.removeFolder(entry.id, this.#subtreeOf(entry.id));
        } else {
          await files.removeFiles([entry.id]);
        }
      }
    });
  }

  /**
   * A change of the user's: a failure is a dialog, then the folders and the shown table again. Whether it worked.
   */
  async #change(work: () => Promise<void>): Promise<boolean> {
    let done = true;

    try {
      await work();
    } catch (error) {
      done = false;
      void this.#dialogs.error({ content: messageOf(error) });
    }

    await this.#run(() => this.#loadFolders());
    this.#tables[this.view].reload();

    return done;
  }

  async #run(work: () => Promise<void>) {
    try {
      await work();
    } catch (error) {
      this.error = messageOf(error);
    }
  }
}

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/** An entry by its name, several by their number: `"a.txt"`, "3 entries". */
/** Hands the browser a content to save as a file of that name. */
function saveAs(content: Blob, name: string) {
  const url = URL.createObjectURL(content);

  Object.assign(document.createElement('a'), { href: url, download: name }).click();
  URL.revokeObjectURL(url);
}

function countOf(entries: readonly Entry[]): string {
  return entries.length === 1 ? `"${entries[0]?.name}"` : `${entries.length} entries`;
}

/** The path of an entry in a mount's folder. */
function joined(folder: string, name: string): string {
  return folder === '/' ? `/${name}` : `${folder}/${name}`;
}

const extensions: Readonly<Record<Exclude<Category, 'storage' | 'folder' | 'other'>, readonly string[]>> = {
  image: ['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg', 'avif', 'bmp', 'heic'],
  document: ['pdf', 'txt', 'md', 'doc', 'docx', 'odt', 'rtf', 'xls', 'xlsx', 'ods', 'csv', 'ppt', 'pptx', 'odp'],
  media: ['mp3', 'wav', 'ogg', 'flac', 'm4a', 'mp4', 'mov', 'webm', 'mkv', 'avi'],
  archive: ['zip', 'tar', 'gz', 'tgz', '7z', 'rar', 'bz2', 'xz'],
};

/** What an entry is: by its type, else by the end of its name. */
function categoryOf({ kind, type, name }: Entry): Category {
  if (kind !== 'file') {
    return kind;
  }

  if (type.startsWith('image/')) {
    return 'image';
  }

  if (type.startsWith('audio/') || type.startsWith('video/')) {
    return 'media';
  }

  const extension = name.includes('.') ? (name.split('.').at(-1) ?? '').toLowerCase() : '';

  for (const category of ['image', 'document', 'media', 'archive'] as const) {
    if (extensions[category].includes(extension)) {
      return category;
    }
  }

  return type.startsWith('text/') ? 'document' : 'other';
}

/** An entry's icon by what it is, its name, and a star after a favorite's. */
function nameOf(entry: Entry): Node {
  const cell = document.createElement('span');
  const icon = document.createElement('span');
  const category = categoryOf(entry);

  cell.style.cssText = 'display: inline-flex; align-items: center; gap: 0.5em; min-width: 0';

  icon.style.cssText = `flex: none; width: 1.25em; height: 1.25em; mask: ${categories[category].icon} center / contain`
    + ` no-repeat; background: ${category === 'folder' ? 'var(--ui-color-accent, currentcolor)' : 'currentcolor'};`
    + ` opacity: ${entry.kind === 'file' ? 0.6 : 1}`;

  const name = Object.assign(document.createElement('span'), { textContent: entry.name });

  name.style.cssText = `overflow: hidden; text-overflow: ellipsis; ${entry.kind === 'file' ? '' : 'font-weight: 600'}`;
  cell.append(icon, name);

  if (entry.favorite) {
    const star = document.createElement('span');

    star.style.cssText = `flex: none; width: 0.875em; height: 0.875em; mask: ${icons.star} center / contain no-repeat;`
      + ' background: light-dark(#d39e1a, #e3b341)';

    cell.append(star);
  }

  return cell;
}

function sizeText(bytes: number, locale = 'en-US'): string {
  const units = ['byte', 'kilobyte', 'megabyte', 'gigabyte'] as const;
  const index = Math.min(units.length - 1, bytes < 1 ? 0 : Math.floor(Math.log(bytes) / Math.log(1024)));

  return new Intl.NumberFormat(locale, { style: 'unit', unit: units[index], maximumFractionDigits: 1 }).format(
    bytes / 1024 ** index,
  );
}

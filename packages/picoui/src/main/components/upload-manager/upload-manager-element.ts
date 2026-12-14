import type {
  ActionSeparator,
  TableActions,
  TableColumns,
  TableController,
  TableFilters,
  UiParams,
  UiTextKey,
  UploadMode,
  UploadPosition,
  UploadService,
} from '../../index.js';
import { ButtonElement } from '../button/button-element.js';
import { generalAction, multiRowAction, singleRowAction } from '../data-table/actions.js';
import { createDataTableController } from '../data-table/controller.js';
import { DataTableElement } from '../data-table/data-table-element.js';
import { dateRangeFilter, selectFilter, textFilter } from '../data-table/filters.js';
import { createDialogsController } from '../dialogs/controller/controller.js';
import type { ArchiveEntry } from '../shared/archive/index.js';
import { createGzip, createTar, createZip } from '../shared/archive/index.js';
import { createRegistry } from '../shared/registry.js';
import { createLocalizer, FALLBACK_LOCALE } from '../shared/texts.js';
import { UiConfigLink } from '../shared/ui-config.js';
import { constant } from '../shared/utils.js';
import { TextFieldElement } from '../text-field/text-field-element.js';
import { createToastsController } from '../toasts/controller.js';
import { formatDate, formatSize } from './format.js';
import { UPLOAD_MANAGER_ICONS } from './icons.js';
import type { ManagedUpload } from './managed-upload.js';
import { managedUploadTag } from './managed-upload.js';
import type { UploadedFileRow } from './uploaded-files.js';
import { DEFAULT_FILE_TYPES, pageOfFiles, rowsOf, SIZE_CLASSES } from './uploaded-files.js';

export { UploadManagerElement };

// The manager's texts: the package's keys `uploadManager…`.
type TextKey = Extract<UiTextKey, `uploadManager${string}`>;

type Text = <K extends TextKey>(key: K, params: UiParams[K]) => string;

// This package's elements inside the manager, under internal tags.
const tableTag = createRegistry('upload-manager-table', () => class extends DataTableElement {});
const buttonTag = createRegistry('upload-manager-button', () => class extends ButtonElement {});
const textFieldTag = createRegistry('upload-manager-text-field', () => class extends TextFieldElement {});

// The dialogs and the toasts of every manager, made with the first one: in the page's provider (their default place),
// so in its theme and texts.
let overlays:
  | { dialogs: ReturnType<typeof createDialogsController>; toasts: ReturnType<typeof createToastsController> }
  | undefined;

const overlaysOf = () => (overlays ??= { dialogs: createDialogsController(), toasts: createToastsController() });

const UPLOAD_POSITIONS = constant(['inline', 'drawer'] as const satisfies readonly UploadPosition[]);

const isUploadPosition = (value: unknown): value is UploadPosition =>
  (UPLOAD_POSITIONS as readonly unknown[]).includes(value);

const UPLOAD_MODES = constant(['direct', 'staged'] as const satisfies readonly UploadMode[]);

const isUploadMode = (value: unknown): value is UploadMode => (UPLOAD_MODES as readonly unknown[]).includes(value);

const SIZE_TEXTS = constant(
  { small: 'uploadManagerSizeSmall', medium: 'uploadManagerSizeMedium', large: 'uploadManagerSizeLarge' } as const,
);

// The properties that an app may set before the element is upgraded (see `#upgradeProperty`).
const PROPERTIES = constant(
  [
    'heading',
    'service',
    'uploadPosition',
    'uploadMode',
    'fileTypes',
  ] as const satisfies readonly (keyof UploadManagerElement)[],
);

const SEPARATOR: ActionSeparator = { type: 'separator' };

// The archives the files download as: a ZIP (every system opens it without a tool) and a gzipped TAR.
type ArchiveFormat = 'zip' | 'tgz';

const ARCHIVE_FORMATS: readonly ArchiveFormat[] = ['zip', 'tgz'];

const ARCHIVES = constant(
  {
    zip: { label: 'ZIP', name: 'download.zip', create: (entries: AsyncIterable<ArchiveEntry>) => createZip(entries) },
    tgz: {
      label: 'TAR.GZ',
      name: 'download.tar.gz',
      create: (entries: AsyncIterable<ArchiveEntry>) => createTar(entries, { gzip: true }),
    },
  } as const,
);

const PAGE_SIZE = 25;

const PAGE_SIZE_OPTIONS = constant([10, 25, 50, 100]);

// From top to bottom: the table, the upload (its dropzone at its top, its list of running uploads below it), the
// staged files' buttons, a little apart. The element grows with its uploads: the table keeps its height, the upload
// grows below it. The height limits: the table's `40rem` (the part `table`; a rule of the page wins, e.g.
// `ui-upload-manager::part(table) { max-height: 15rem; }`), then its rows scroll; the upload's `15rem`, then its list
// scrolls (the file upload is never lower than its dropzone). The table's host is a flex column: its root's
// `max-height: 100%` does not resolve in an element without a definite height.
const STYLES = `
  :host { display: flex; flex-direction: column; gap: 0.5rem; }
  :host([hidden]) { display: none; }
  .upload-manager__table { display: flex; flex-direction: column; min-height: 0; max-height: 40rem; }
  .upload-manager__table a { color: inherit; text-decoration: none; }
  .upload-manager__table a:hover { text-decoration: underline; }
  .upload-manager__upload { max-height: 15rem; }
  .upload-manager__staged { display: flex; justify-content: flex-end; gap: 0.5rem; }
  .upload-manager__staged[hidden] { display: none; }
`;

let styleSheet: CSSStyleSheet | undefined;

/**
 * The files of one place (from its service): a data table (search, filters by name, type, size, date and author,
 * sorting, paging), the upload below it or in a drawer, download (also as an archive), rename, and delete with a
 * confirmation, with toasts for what happened. Its theme and texts are its provider's.
 *
 * @csspart table - The data table of the files (its height limit: `max-height`, `40rem` by default).
 * @customElement
 */
class UploadManagerElement extends HTMLElement {
  static readonly observedAttributes: readonly string[] = ['heading', 'upload-position', 'upload-mode'];

  readonly #shadow: ShadowRoot;
  readonly #table: DataTableElement;
  // Staged, below the dropzone: "Add files" and "Discard" while files are staged.
  readonly #staged: HTMLElement;
  readonly #add: ButtonElement;
  readonly #discard: ButtonElement;
  // The provider's theme and adapter: the file upload is made anew for them, the texts set again.
  readonly #link = new UiConfigLink({
    config: () => {
      this.#renewUpload();
      this.#renderTexts();
    },
    texts: () => this.#renderTexts(),
  });
  #upload: ManagedUpload;
  #uploadTag: string;
  #service: UploadService | null = null;
  #fileTypes: readonly string[] = DEFAULT_FILE_TYPES;
  // The service the table was set up with.
  #used: UploadService | null = null;
  #currentMode: UploadMode = 'direct';
  #controller: TableController<UploadedFileRow> | undefined;

  constructor() {
    super();

    const shadow = this.attachShadow({ mode: 'open' });

    this.#shadow = shadow;
    styleSheet ??= new CSSStyleSheet();
    styleSheet.replaceSync(STYLES);
    shadow.adoptedStyleSheets = [styleSheet];
    this.#uploadTag = managedUploadTag(this.#link.theme, this.#link.i18n);
    this.#upload = this.#createUpload(this.#uploadTag);
    this.#table = document.createElement(tableTag()) as DataTableElement;
    // Compact: the pager in the toolbar, on the search's line (its range has the total).
    this.#table.setAttribute('part', 'table');
    this.#table.classList.add('upload-manager__table');
    this.#table.searchable = true;
    this.#table.reloadable = true;
    this.#table.density = 'compact';
    this.#table.pagerPosition = 'toolbar';
    this.#table.pageSizeOptions = PAGE_SIZE_OPTIONS;
    this.#table.pageSize = PAGE_SIZE;
    this.#add = stagedButton('primary');
    this.#discard = stagedButton('secondary');
    this.#add.addEventListener('click', () => void this.#addStaged());
    this.#discard.addEventListener('click', () => void this.#discardStaged());
    this.#staged = document.createElement('div');
    this.#staged.className = 'upload-manager__staged';
    this.#staged.hidden = true;
    this.#staged.append(this.#discard, this.#add);
    shadow.append(this.#table, this.#upload, this.#staged);

    for (const property of PROPERTIES) {
      this.#upgradeProperty(property);
    }
  }

  /** The title above the table; '' shows none. */
  get heading(): string {
    return this.getAttribute('heading') ?? '';
  }

  set heading(value: string) {
    this.setAttribute('heading', value);
  }

  /** Where the files come from; null (the default): none, the element is empty. */
  get service(): UploadService | null {
    return this.#service;
  }

  set service(value: UploadService | null) {
    this.#service = value;
    this.#setup();
  }

  /**
   * Where the upload is (the attribute `upload-position`): `inline` (the default) a dropzone below the table, `drawer`
   * an "Upload" action in the table's toolbar that opens a drawer with it. An invalid attribute is `inline`; an invalid
   * property throws a `RangeError`.
   */
  get uploadPosition(): UploadPosition {
    const value = this.getAttribute('upload-position');

    return isUploadPosition(value) ? value : 'inline';
  }

  set uploadPosition(value: UploadPosition) {
    if (!isUploadPosition(value)) {
      throw new RangeError(`Invalid uploadPosition: ${String(value)}`);
    }

    this.setAttribute('upload-position', value);
  }

  /**
   * When the uploaded files are added (the attribute `upload-mode`): `direct` (the default) at once, each file when it
   * is uploaded; `staged` on Apply (in the drawer) or "Add files" (below the dropzone), so they can be discarded first.
   * Staged needs the service's `commit`. An invalid attribute is `direct`; an invalid property throws a `RangeError`.
   */
  get uploadMode(): UploadMode {
    const value = this.getAttribute('upload-mode');

    return isUploadMode(value) ? value : 'direct';
  }

  set uploadMode(value: UploadMode) {
    if (!isUploadMode(value)) {
      throw new RangeError(`Invalid uploadMode: ${String(value)}`);
    }

    this.setAttribute('upload-mode', value);
  }

  /**
   * The options of the filter "Type" (the extensions in capitals, like the column: `['PDF', 'PNG']`); by default the
   * usual documents, archives and images; `[]`: no type filter. Only a property.
   */
  get fileTypes(): readonly string[] {
    return this.#fileTypes;
  }

  // A copy in capitals (the column's); the table is set up again.
  set fileTypes(value: readonly string[]) {
    this.#fileTypes = Object.freeze(value.map((type) => type.toUpperCase()));
    this.#setup();
  }

  /** Loads the files again. */
  reload(): void {
    this.#controller?.reload();
  }

  // Another heading, position or mode: the table starts again (its first page).
  attributeChangedCallback(_name: string, _old: string | null, _value: string | null): void {
    this.#setup();
  }

  connectedCallback(): void {
    this.#link.connect(this);
    this.#renewUpload();

    if (this.#controller === undefined) {
      this.#setup();
    }
  }

  // Off the page (not only moved): the staged files are discarded.
  disconnectedCallback(): void {
    this.#link.disconnect();
    queueMicrotask(() => {
      if (!this.isConnected) {
        this.#forgetStaged();
      }
    });
  }

  // A property set before the element was upgraded is an own property of the instance that hides our accessor.
  #upgradeProperty(property: string): void {
    if (Object.hasOwn(this, property)) {
      const value: unknown = Reflect.get(this, property);

      Reflect.deleteProperty(this, property);
      Reflect.set(this, property, value);
    }
  }

  // Only while on the page: an element that is only created (e.g. before its properties are set) loads nothing.
  #setup(): void {
    if (!this.isConnected) {
      return;
    }

    const service = this.#service;
    const staged = this.uploadMode === 'staged';

    if (staged && service !== null && service.commit === undefined) {
      throw new TypeError('uploadMode "staged" needs the service\'s commit');
    }

    // Another service or mode: what is staged for the old one is discarded.
    if (service !== this.#used || this.uploadMode !== this.#currentMode) {
      this.#forgetStaged();
    }

    this.#used = service;
    this.#currentMode = this.uploadMode;
    // Staged, an uploaded file stays in the list until it is added or discarded.
    this.#upload.removeDone = !staged;

    // Without a service the element is empty (no dropzone either).
    this.#controller = service === null ? undefined : this.#createController(service);
    this.#parkUpload();
    this.#upload.upload = this.#uploadFunction();
    this.#table.controller = this.#controller ?? null;
    this.#renderStaged();
  }

  // What uploads a file: the service's `upload`; staged, it gives the staged file's id, else the table loads again.
  #uploadFunction(): ManagedUpload['upload'] {
    const service = this.#used;
    const staged = this.#currentMode === 'staged';

    if (service === null) {
      return null;
    }

    return async (params) => {
      let id: string | void;

      try {
        id = await service.upload(params);
      } catch (error) {
        // The drawer is closed: the file upload's own message is not on screen.
        if (this.#upload.parentNode === this.#shadow && this.uploadPosition === 'drawer') {
          overlaysOf().toasts.error(
            this.#text('uploadManagerUploadFailed', { name: params.file.name, error: messageOf(error) }),
          );
        }

        throw error;
      }

      if (staged) {
        return id ?? params.file.name;
      }

      this.reload();

      return undefined;
    };
  }

  // A file upload of a class (a theme and an adapter): each file goes to the service at once, and the table loads
  // again after each one. An uploaded file then leaves the dropzone's list by itself (it is in the table); a failed
  // one stays there.
  #createUpload(tag: string): ManagedUpload {
    const upload = document.createElement(tag) as ManagedUpload;

    upload.multiple = true;
    upload.classList.add('upload-manager__upload');
    upload.dropzonePosition = 'top';
    upload.removeDone = true;
    upload.goHome = () => this.#parkUpload();
    upload.addEventListener('change', () => {
      this.#renderStaged();
      this.#renewUpload();
    });

    return upload;
  }

  // The provider's theme or adapter changed: another file upload in the old one's place. Only while it is in the
  // manager (not in the drawer) and has no files: an upload on its way goes on, and the new look comes after it.
  #renewUpload(): void {
    const tag = managedUploadTag(this.#link.theme, this.#link.i18n);

    if (tag === this.#uploadTag || this.#upload.parentNode !== this.#shadow || this.#upload.items.length > 0) {
      return;
    }

    const upload = this.#createUpload(tag);

    upload.removeDone = this.#upload.removeDone;
    upload.density = this.#upload.density;
    upload.hidden = this.#upload.hidden;
    upload.upload = this.#upload.upload;
    this.#upload.goHome = null;
    this.#upload.replaceWith(upload);
    this.#upload = upload;
    this.#uploadTag = tag;
  }

  // The language (or the provider) changed: the texts the manager made itself, set again (the table calls its text
  // functions itself).
  #renderTexts(): void {
    this.#controller?.update({ filters: this.#filters() });
    this.#renderStaged();
  }

  // The ids of the staged files (the uploaded ones), and whether one is still on its way or failed.
  #stagedState(): { ids: string[]; unfinished: boolean } {
    const items = this.#upload.items;

    return {
      ids: items.flatMap((item) => (item.status === 'done' && item.result !== undefined ? [item.result] : [])),
      unfinished: items.some((item) => item.status !== 'done' && item.status !== 'rejected'),
    };
  }

  // The buttons below the dropzone: staged and inline, while there are files.
  #renderStaged(): void {
    const text = this.#text;
    const { ids } = this.#stagedState();
    const shown = this.uploadMode === 'staged' && this.uploadPosition === 'inline' && this.#controller !== undefined
      && this.#upload.items.length > 0;

    this.#staged.hidden = !shown;
    this.#add.textContent = text('uploadManagerAddFiles', { count: ids.length });
    this.#discard.textContent = text('uploadManagerDiscardFiles', null);
  }

  // Adds the staged files (the service's `commit`): a toast, the list emptied, the table loaded again. Not while one
  // is unfinished: the message below the dropzone, or the drawer's note (`refuse`). Resolves whether they were added.
  async #commitStaged(refuse: (message: string) => void): Promise<boolean> {
    const text = this.#text;
    const { ids, unfinished } = this.#stagedState();
    const service = this.#used;

    if (unfinished) {
      refuse(text('uploadManagerStagedPending', null));

      return false;
    }

    if (ids.length === 0 || service === null) {
      return true;
    }

    try {
      await service.commit?.(ids);
    } catch (error) {
      refuse(text('uploadManagerAddFailed', { error: messageOf(error) }));

      return false;
    }

    this.#upload.clearFiles();
    overlaysOf().toasts.success(text('uploadManagerAdded', { count: ids.length }));
    this.reload();

    return true;
  }

  async #addStaged(): Promise<void> {
    this.#upload.error = '';
    await this.#commitStaged((message) => {
      this.#upload.error = message;
    });
  }

  #discardStaged(): void {
    this.#upload.error = '';
    this.#forgetStaged();
  }

  // The staged files discarded at the service (its failure ignored: they are forgotten anyway), the list emptied.
  #forgetStaged(): void {
    const { ids } = this.#stagedState();

    if (this.#upload.items.length === 0) {
      return;
    }

    if (ids.length > 0) {
      void this.#used?.discard?.(ids).catch(() => {});
    }

    this.#upload.clearFiles();
  }

  // A text in the provider's language now (the table calls its text functions again when it changes).
  readonly #text: Text = (key, params) => createLocalizer(this.#link.i18n)(key, params);

  #locale(): string {
    return this.#link.i18n?.currentLocale() ?? FALLBACK_LOCALE;
  }

  // The size classes' labels in the language now (set again when it changes).
  #filters(): TableFilters {
    const text = this.#text;

    return {
      name: textFilter(),
      ...(this.#fileTypes.length === 0 ? {} : { type: selectFilter({ options: this.#fileTypes, multiple: true }) }),
      size: selectFilter({
        options: SIZE_CLASSES.map(({ value }) => ({ value, label: text(SIZE_TEXTS[value], null) })),
        multiple: true,
      }),
      date: dateRangeFilter(),
      author: textFilter(),
    };
  }

  #createController(service: UploadService): TableController<UploadedFileRow> {
    const text = this.#text;
    const heading = this.heading;
    const allLabel = (format: ArchiveFormat) => () =>
      text('uploadManagerDownloadAll', { format: ARCHIVES[format].label });

    const columns: TableColumns<UploadedFileRow> = [
      {
        key: 'name',
        header: () => text('uploadManagerColumnName', null),
        width: 3,
        sortable: true,
        render: (row) => downloadLink(row),
      },
      { key: 'type', header: () => text('uploadManagerColumnType', null), width: 1, sortable: true },
      {
        key: 'size',
        header: () => text('uploadManagerColumnSize', null),
        width: 1.2,
        sortable: true,
        align: 'end',
        render: (row) => formatSize(row.size, this.#locale()),
      },
      {
        key: 'date',
        header: () => text('uploadManagerColumnDate', null),
        width: 2,
        sortable: true,
        wrap: true,
        render: (row) => formatDate(row.date, this.#locale()),
      },
      { key: 'author', header: () => text('uploadManagerColumnAuthor', null), width: 1.5, sortable: true },
    ];

    const actions: TableActions<UploadedFileRow> = [
      // Only with the upload in a drawer: inline, the dropzone is on screen.
      ...(this.uploadPosition === 'drawer'
        ? [
          generalAction('upload', () => this.#openUploadDrawer(), {
            label: () => text('uploadManagerUpload', null),
            icon: UPLOAD_MANAGER_ICONS.upload,
            variant: 'primary',
          }),
        ]
        : []),
      // The selected files in the selection bar (one also as it is), all files in the bar (each place shows only
      // its own items), in each format.
      {
        type: 'menu',
        key: 'download',
        label: () => text('uploadManagerDownload', null),
        icon: UPLOAD_MANAGER_ICONS.download,
        actions: [
          // Not in the context menu: the row's own "Download" is there.
          singleRowAction<UploadedFileRow>('download-selected-file', download, {
            label: () => text('uploadManagerDownloadSelectedFile', null),
            show: 'toolbar',
            contextMenu: false,
          }),
          // gzip holds one file: only for a single one.
          singleRowAction<UploadedFileRow>('download-selected-file-gz', (row) => this.#downloadGzipped(row), {
            label: () => text('uploadManagerDownloadSelectedFileGz', null),
            show: 'toolbar',
          }),
          // Between the single file's items and the archives (the table leaves it out when nothing comes before it).
          SEPARATOR,
          ...ARCHIVE_FORMATS.map((format) =>
            multiRowAction<UploadedFileRow>(`download-selected-${format}`, (rows) => this.#download(rows, format), {
              // "Selected file as ZIP" while one is selected (the table reads the labels again when it changes).
              label: () =>
                text('uploadManagerDownloadSelected', {
                  count: this.#controller?.getSelectedRows().length ?? 0,
                  format: ARCHIVES[format].label,
                }),
            })
          ),
          SEPARATOR,
          // All files in both bars: a general action shows only without a selection, so in the selection bar the
          // same as an action of the selected rows, which ignores them (not in the context menu: the general one
          // is there).
          ...ARCHIVE_FORMATS.flatMap((format) => [
            generalAction(`download-all-${format}`, () => this.#downloadAll(service, format), {
              label: allLabel(format),
            }),
            multiRowAction<UploadedFileRow>(
              `download-all-${format}-with-selection`,
              () => this.#downloadAll(service, format),
              { label: allLabel(format), contextMenu: false },
            ),
          ]),
        ],
      },
      multiRowAction<UploadedFileRow>('delete', (rows) => this.#delete(service, rows), {
        label: () => text('uploadManagerDelete', null),
        icon: UPLOAD_MANAGER_ICONS.delete,
        variant: 'danger',
      }),
      singleRowAction<UploadedFileRow>('download-one', download, {
        icon: UPLOAD_MANAGER_ICONS.download,
        tip: () => text('uploadManagerDownload', null),
        show: 'column',
      }),
      // Only where the service can rename.
      ...(service.rename === undefined
        ? []
        : [
          singleRowAction<UploadedFileRow>('rename', (row) => this.#rename(service, row), {
            icon: UPLOAD_MANAGER_ICONS.rename,
            label: () => text('uploadManagerRename', null),
            tip: () => text('uploadManagerRenameTitle', null),
            show: 'column',
          }),
        ]),
      singleRowAction<UploadedFileRow>('delete-one', (row) => this.#delete(service, [row]), {
        icon: UPLOAD_MANAGER_ICONS.delete,
        tip: () => text('uploadManagerDeleteOne', null),
        show: 'column',
      }),
    ];

    return createDataTableController<UploadedFileRow>({
      source: async (query, signal) => pageOfFiles(rowsOf(await service.list(signal)), query),
      rowKey: 'name',
      ...(heading === '' ? {} : { title: heading }),
      empty: () => text('uploadManagerEmpty', null),
      defaultSort: { key: 'name', direction: 'asc' },
      columns,
      filters: this.#filters(),
      actions,
    });
  }

  // The file upload in the manager's shadow root: below the table (inline, compact), or hidden while the drawer is
  // closed, so its running uploads go on (they would abort off the page) and the drawer shows them again.
  #parkUpload(): void {
    if (this.#upload.parentNode !== this.#shadow) {
      this.#shadow.insertBefore(this.#upload, this.#staged);
    }

    this.#upload.density = 'compact';
    // Without a service (no table either), or while it waits for the drawer.
    this.#upload.hidden = this.#controller === undefined || this.uploadPosition === 'drawer';
  }

  // The drawer with the file upload (normal density: it has the room). Closing it puts the upload back, after the
  // drawer's slide-out (`goHome`).
  async #openUploadDrawer(): Promise<void> {
    const text = this.#text;

    this.#upload.hidden = false;
    this.#upload.density = 'normal';

    if (this.uploadMode === 'direct') {
      await overlaysOf().dialogs.info({
        surface: 'drawer',
        icon: false,
        title: text('uploadManagerUploadTitle', null),
        content: this.#upload,
        buttons: { ok: text('uploadManagerClose', null) },
      });

      return;
    }

    // Staged: Apply adds the files, Cancel (also Escape, ×) discards them, after a question when there are some.
    const form = overlaysOf().dialogs.form({
      surface: 'drawer',
      title: text('uploadManagerUploadTitle', null),
      content: this.#upload,
      buttons: { confirm: text('uploadManagerApply', null) },
      guardClose: true,
    });

    for await (const attempt of form) {
      if (attempt.kind === 'close') {
        const discard = this.#upload.items.length === 0 || (await attempt.askDiscard());

        if (discard) {
          this.#forgetStaged();
          attempt.accept();
        } else {
          attempt.reject();
        }
      } else if (await this.#commitStaged((message) => attempt.reject(message))) {
        attempt.accept();
      }
    }
  }

  // Every file of the service, not only the page.
  async #downloadAll(service: UploadService, format: ArchiveFormat): Promise<void> {
    let rows: readonly UploadedFileRow[];

    try {
      rows = rowsOf(await service.list(new AbortController().signal));
    } catch (error) {
      overlaysOf().toasts.error({ message: this.#text('uploadManagerDownloadFailed', { error: messageOf(error) }) });

      return;
    }

    await this.#download(rows, format);
  }

  // The files as one archive made here, also a single one (the format was chosen; the row's own button downloads it
  // as it is), each file fetched from its URL while it is packed, with a toast while packing, then done or the error.
  async #download(rows: readonly UploadedFileRow[], format: ArchiveFormat): Promise<void> {
    const text = this.#text;
    const { label, name, create } = ARCHIVES[format];
    const count = rows.length;

    try {
      const archive = await overlaysOf().toasts.promise(create(fetched(rows)), {
        loading: { message: text('uploadManagerPacking', { count, format: label }) },
        success: { message: text('uploadManagerPacked', { count, format: label }) },
        error: (error) => ({ message: text('uploadManagerDownloadFailed', { error: messageOf(error) }) }),
      });

      save(archive, name);
    } catch {
      // Told by the toast.
    }
  }

  // One file gzipped (`<name>.gz`), with a toast while packing, then done or the error.
  async #downloadGzipped(row: UploadedFileRow): Promise<void> {
    const text = this.#text;

    try {
      const gzipped = await overlaysOf().toasts.promise(gzip(row), {
        loading: { message: text('uploadManagerPacking', { count: 1, format: 'GZ' }) },
        success: { message: text('uploadManagerPacked', { count: 1, format: 'GZ' }) },
        error: (error) => ({ message: text('uploadManagerDownloadFailed', { error: messageOf(error) }) }),
      });

      save(gzipped, `${row.name}.gz`);
    } catch {
      // Told by the toast.
    }
  }

  // The name in a form dialog (a text field of this package), preselected without its extension; it stays open until
  // the service renamed it, a refusal its note. An empty name is refused, the same name changes nothing.
  async #rename(service: UploadService, row: UploadedFileRow): Promise<void> {
    const text = this.#text;
    const field = renameField(row.name, text('uploadManagerRenameName', null));
    const form = overlaysOf().dialogs.form({
      title: text('uploadManagerRenameTitle', null),
      content: field,
      buttons: { confirm: text('uploadManagerRename', null) },
    });
    let renamed: string | undefined;

    for await (const attempt of form) {
      const name = field.value.trim();

      if (name === '') {
        attempt.reject(text('uploadManagerRenameEmpty', null));
        continue;
      }

      try {
        if (name !== row.name) {
          await service.rename?.(row.name, name);
          renamed = name;
        }

        attempt.accept();
      } catch (error) {
        attempt.reject(messageOf(error));
      }
    }

    if (renamed !== undefined) {
      overlaysOf().toasts.success(text('uploadManagerRenamed', { name: renamed }));
      this.reload();
    }
  }

  // Asks first (critical: no confirm on Enter); the dialog stays open until the files are deleted (a scope).
  async #delete(service: UploadService, rows: readonly UploadedFileRow[]): Promise<void> {
    const text = this.#text;
    const names = rows.map((row) => row.name);
    const count = names.length;
    using scope = overlaysOf().dialogs.scope();

    const answer = await scope.confirm({
      critical: true,
      title: text('uploadManagerDeleteTitle', { count }),
      content: count === 1
        ? text('uploadManagerDeleteQuestion', { name: names[0] ?? '' })
        : fileList(text('uploadManagerDeleteQuestionMany', { count }), names),
      buttons: { confirm: text('uploadManagerDelete', null) },
    });

    if (answer.canceled) {
      return;
    }

    try {
      await Promise.all(names.map((name) => service.delete(name)));
      overlaysOf().toasts.success(text('uploadManagerDeleted', { count }));
    } catch (error) {
      overlaysOf().toasts.error({
        message: text('uploadManagerDeleteFailed', { error: error instanceof Error ? error.message : String(error) }),
      });
    } finally {
      this.#controller?.clearRowSelection();
      this.reload();
    }
  }
}

// The files of the rows for the ZIP, each fetched only when it is packed (the page's cookies go along on its own
// server; another one needs CORS).
async function* fetched(rows: readonly UploadedFileRow[]): AsyncGenerator<ArchiveEntry> {
  for (const row of rows) {
    const response = await fetch(row.url);

    if (!response.ok) {
      throw new Error(`${row.name}: ${response.status} ${response.statusText}`.trim());
    }

    yield { name: row.name, data: await response.blob(), date: row.date };
  }
}

// The file of a row, fetched from its URL and gzipped.
async function gzip(row: UploadedFileRow): Promise<Blob> {
  const response = await fetch(row.url);

  if (!response.ok) {
    throw new Error(`${row.name}: ${response.status} ${response.statusText}`.trim());
  }

  return createGzip(await response.blob());
}

// A made file, saved by a link to its object URL (released after the click has taken it).
function save(blob: Blob, name: string): void {
  const link = document.createElement('a');

  link.href = URL.createObjectURL(blob);
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

// A button below the dropzone: the package's.
function stagedButton(variant: 'primary' | 'secondary'): ButtonElement {
  const button = document.createElement(buttonTag()) as ButtonElement;

  button.type = 'button';
  button.variant = variant;

  return button;
}

// The name's field of the rename dialog: with the focus when the dialog opens, the name selected without its extension.
function renameField(name: string, label: string): TextFieldElement {
  const field = document.createElement(textFieldTag()) as TextFieldElement;
  const dot = name.lastIndexOf('.');

  field.name = 'name';
  field.label = label;
  field.value = name;
  field.setAttribute('autofocus', '');
  // After the dialog focused it (which selects the whole text).
  field.addEventListener(
    'focus',
    () => requestAnimationFrame(() => field.setSelectionRange(0, dot > 0 ? dot : name.length)),
    {
      once: true,
    },
  );

  return field;
}

// A question above the files' names.
function fileList(question: string, names: readonly string[]): HTMLElement {
  const root = document.createElement('div');
  const paragraph = document.createElement('p');
  const list = document.createElement('ul');

  paragraph.textContent = question;
  list.append(...names.map((name) => {
    const item = document.createElement('li');

    item.textContent = name;

    return item;
  }));
  root.append(paragraph, list);

  return root;
}

// The name as a link that downloads the file.
function downloadLink(row: UploadedFileRow): HTMLAnchorElement {
  const link = document.createElement('a');

  link.href = row.url;
  link.download = row.name;
  link.textContent = row.name;

  return link;
}

// A link with `download`, clicked by script.
function download(row: UploadedFileRow): void {
  const link = document.createElement('a');

  link.href = row.url;
  link.download = row.name;
  link.click();
}

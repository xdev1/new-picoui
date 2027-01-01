import type { TableController } from 'picoui';
import { ButtonElement, createDataTableController, DataTableElement, DialogsController } from 'picoui';
import type { ComponentHost } from 'picoui/internal';
import { component, constant, createHost, createRegistry, css, localeOf } from 'picoui/internal';

import type { UploadMode, UploadPosition, UploadService } from './api.js';
import type { ArchiveFormat } from './downloads.js';
import { downloadArchive, downloadGzipped, messageOf } from './downloads.js';
import { askToDelete, renameByDialog } from './file-dialogs.js';
import { fileActions, fileColumns, fileFilters } from './files-table.js';
import type { ManagedUpload } from './managed-upload.js';
import { managedUploadTag } from './managed-upload.js';
import type { Localizer } from './texts/localizer.js';
import { createLocalizer } from './texts/localizer.js';
import { toastsAt } from './toasts.js';
import type { UploadedFileRow } from './uploaded-files.js';
import { defaultFileTypes, pageOfFiles, rowsOf } from './uploaded-files.js';

export { UploadManagerElement };

const tableTag = createRegistry('upload-manager-table', () => class extends DataTableElement {});
const buttonTag = createRegistry('upload-manager-button', () => class extends ButtonElement {});

const PAGE_SIZE = 25;

const pageSizes = constant([10, 25, 50, 100]);

// The height is the table's, whose rows then scroll; the upload grows below it, up to its own limit.
const styles = css`
  :host {
    display: flex;
    flex-direction: column;
    gap: 0.5em;
    font-size: var(--ui-large-font-size);
  }

  :host([hidden]) {
    display: none;
  }

  .table {
    min-height: 0;
    max-height: 40em;

    & a {
      color: inherit;
      text-decoration: none;

      &:hover {
        text-decoration: underline;
      }
    }
  }

  .upload {
    max-height: 15em;
  }

  .staged {
    display: flex;
    justify-content: flex-end;
    gap: 0.5em;
  }

  .place[hidden],
  .staged[hidden] {
    display: none;
  }
`;

/**
 * The files of one place, e.g. the attachments of a record: a table with search, filters, sorting and paging, and the
 * upload, the download (also as an archive), the renaming and the deleting of a file. The app gives the `service` that
 * does it.
 *
 * `pico-upload-manager/upload-manager` registers it as `<ui-upload-manager>`; an app may register it under a tag of its
 * own. Its theme and texts come from the nearest `<ui-app-root>`.
 *
 * Its part: `table` (the table of the files; its height limit is its `max-height`, `40em` by default).
 */
class UploadManagerElement extends component({
  props: {
    heading: {
      type: String,
      default: '',
      attr: { reflected: true },
    },
    service: {
      type: Object,
      default: null as UploadService | null,
    },
    uploadPosition: {
      type: String,
      default: 'inline' as UploadPosition,
      check: (value) => value === 'inline' || value === 'drawer',
      attr: { reflected: true },
    },
    uploadMode: {
      type: String,
      default: 'direct' as UploadMode,
      check: (value) => value === 'direct' || value === 'staged',
      attr: { reflected: true },
    },
    fileTypes: {
      type: Array,
      default: defaultFileTypes as readonly string[],
      // In capitals, like the column.
      normalize: (value) => value.map((type) => type.toUpperCase()),
    },
  },
  styles,
}) {
  readonly #host: ComponentHost = createHost(this);

  readonly #dialogs = new DialogsController(this);

  readonly #table = document.createElement(tableTag()) as DataTableElement;

  // Where the file upload is while it is not in the drawer.
  readonly #place = document.createElement('div');

  readonly #upload = document.createElement(managedUploadTag()) as ManagedUpload;

  // The buttons for the staged files, below the dropzone.
  readonly #staged = document.createElement('div');

  readonly #add: ButtonElement;

  readonly #discard: ButtonElement;

  #controller: TableController<UploadedFileRow> | null = null;

  // What the table was made with.
  #used: { service: UploadService | null; position: UploadPosition; mode: UploadMode } = {
    service: null,
    position: 'inline',
    mode: 'direct',
  };

  // What the table shows of the props and the language.
  #shown: readonly unknown[] = [];

  constructor() {
    super();

    this.#table.className = 'table';
    this.#table.setAttribute('part', 'table');
    this.#table.searchable = true;
    this.#table.reloadable = true;
    this.#table.density = 'compact';
    // On the search's line.
    this.#table.pagerPosition = 'toolbar';
    this.#table.pageSizeOptions = pageSizes;
    this.#table.pageSize = PAGE_SIZE;

    this.#upload.className = 'upload';
    this.#upload.multiple = true;
    this.#upload.dropzonePosition = 'top';
    this.#upload.goHome = () => this.#park();
    this.#upload.addEventListener('change', () => this.#host.requestUpdate());

    this.#discard = buttonOf('secondary', () => {
      this.#upload.error = '';
      this.#forgetStaged();
    });

    this.#add = buttonOf('primary', () => {
      this.#upload.error = '';
      void this.#commitStaged((message) => this.#upload.error = message);
    });

    this.#place.className = 'place';
    this.#place.hidden = true;
    this.#place.append(this.#upload);
    this.#staged.className = 'staged';
    this.#staged.append(this.#discard, this.#add);
    this.shadowRoot!.append(this.#table, this.#place, this.#staged);

    this.#host.addController({
      hostUpdate: () => this.#render(),
      hostDisconnected: () =>
        // A move takes it out and puts it in again at once: all of it stays.
        queueMicrotask(() => {
          if (!this.isConnected) {
            this.#forgetStaged();
            this.#dialogs.abortAll();
          }
        }),
    });
  }

  /** Loads the files again. */
  reload(): void {
    this.#controller?.reload();
  }

  // In the provider's language now, also where it is kept.
  readonly #text: Localizer = (key, params) => createLocalizer(this.#host.i18n)(key, params);

  #render(): void {
    const { service, uploadPosition: position, uploadMode: mode, heading, fileTypes } = this;
    const used = this.#used;
    const isOther = service !== used.service || position !== used.position || mode !== used.mode;
    const shown = [heading, fileTypes, this.#host.i18n, this.#locale()];

    if (isOther) {
      // What is staged is the old service's.
      if (service !== used.service || mode !== used.mode) {
        this.#forgetStaged();
      }

      this.#used = { service, position, mode };
      this.#setUp();
    } else if (shown.some((value, index) => value !== this.#shown[index])) {
      this.#controller?.update({ title: heading, filters: fileFilters(this.#text, fileTypes) });
    }

    this.#shown = shown;
    this.#renderStaged();
  }

  // Another table: it starts with its first page.
  #setUp(): void {
    const { service, mode } = this.#used;
    const isStaged = mode === 'staged';
    const isPossible = service !== null && !(isStaged && service.commit === undefined);

    this.#controller = isPossible ? this.#createController(service) : null;
    this.#table.controller = this.#controller;
    // Staged, an uploaded file stays in the list until it is added or discarded.
    this.#upload.removeDone = !isStaged;
    this.#upload.upload = isPossible ? this.#uploadBy(service, isStaged) : null;
    this.#park();

    if (service !== null && !isPossible) {
      throw new TypeError('The upload mode "staged" needs a `commit` of the service.');
    }
  }

  #createController(service: UploadService): TableController<UploadedFileRow> {
    const text = this.#text;

    return createDataTableController<UploadedFileRow>({
      source: async (query, signal) => pageOfFiles(rowsOf(await service.list(signal)), query),
      rowKey: 'name',
      title: this.heading,
      empty: () => text('empty', null),
      defaultSort: { key: 'name', direction: 'asc' },
      columns: fileColumns(text, () => this.#locale()),
      filters: fileFilters(text, this.fileTypes),
      actions: fileActions(text, {
        upload: this.#used.position === 'drawer' ? () => void this.#openDrawer() : null,
        rename: service.rename === undefined ? null : (row) => void this.#rename(service, row),
        remove: (rows) => void this.#delete(service, rows),
        download: (rows, format) => void downloadArchive(rows, format, this.#downloads),
        downloadGzipped: (row) => void downloadGzipped(row, this.#downloads),
        downloadAll: (format) => void this.#downloadAll(service, format),
        selectedCount: () => this.#controller?.getSelectedRows().length ?? 0,
      }),
    });
  }

  // What uploads a file; staged, it gives the staged file's id, else the table loads again.
  #uploadBy(service: UploadService, isStaged: boolean): ManagedUpload['upload'] {
    return async (params) => {
      let id: string | void;

      try {
        id = await service.upload(params);
      } catch (error) {
        // While the drawer is closed, the file upload's own message is out of sight.
        if (this.#place.hidden && this.#upload.parentNode === this.#place && !params.signal.aborted) {
          toastsAt(this).error(this.#text('uploadFailed', { name: params.file.name, error: messageOf(error) }));
        }

        throw error;
      }

      if (isStaged) {
        return id ?? params.file.name;
      }

      this.reload();

      return undefined;
    };
  }

  // The file upload in its place: below the table, or hidden there while the drawer is closed, so its uploads go on
  // (off the page they would be aborted) and the drawer shows them again.
  #park(): void {
    if (this.#upload.parentNode !== this.#place) {
      this.#place.append(this.#upload);
    }

    this.#upload.density = 'compact';
    this.#place.hidden = this.#controller === null || this.#used.position === 'drawer';
  }

  // Closing the drawer puts the file upload back, once it slid out (`goHome`).
  async #openDrawer(): Promise<void> {
    const text = this.#text;
    const title = text('uploadTitle', null);

    this.#upload.density = 'normal';

    if (this.#used.mode === 'direct') {
      await this.#dialogs.info({
        surface: 'drawer',
        icon: false,
        title,
        content: this.#upload,
        buttons: { ok: text('close', null) },
      });

      return;
    }

    const form = this.#dialogs.formAttempts({
      surface: 'drawer',
      title,
      content: this.#upload,
      buttons: { confirm: text('apply', null) },
      guardClose: true,
    });

    for await (const attempt of form) {
      if (attempt.kind !== 'close') {
        if (await this.#commitStaged((message) => attempt.reject(message))) {
          attempt.accept();
        }
      } else if (this.#upload.items.length === 0 || (await attempt.askDiscard())) {
        this.#forgetStaged();
        attempt.accept();
      } else {
        attempt.reject();
      }
    }
  }

  #stagedIds(): readonly string[] {
    return this.#upload.items.flatMap(({ status, result }) =>
      status === 'done' && result !== undefined ? [result] : []
    );
  }

  #renderStaged(): void {
    const { position, mode } = this.#used;

    this.#staged.hidden = this.#controller === null || mode === 'direct' || position === 'drawer'
      || this.#upload.items.length === 0;

    this.#add.textContent = this.#text('addFiles', { count: this.#stagedIds().length });
    this.#discard.textContent = this.#text('discardFiles', null);
  }

  // Adds the staged files; gives whether they are, else `refuse` tells why not.
  async #commitStaged(refuse: (message: string) => void): Promise<boolean> {
    const text = this.#text;
    const { service } = this.#used;
    const ids = this.#stagedIds();

    if (this.#upload.items.some(({ status }) => status !== 'done' && status !== 'rejected')) {
      refuse(text('stagedPending', null));

      return false;
    }

    if (ids.length === 0) {
      return true;
    }

    try {
      await service?.commit?.(ids);
    } catch (error) {
      refuse(text('addFailed', { error: messageOf(error) }));

      return false;
    }

    this.#upload.clearFiles();
    toastsAt(this).success(text('added', { count: ids.length }));
    this.reload();

    return true;
  }

  // Empties the list; the service's failure to discard is ignored: the files are forgotten anyway.
  #forgetStaged(): void {
    const ids = this.#stagedIds();

    if (this.#upload.items.length === 0) {
      return;
    }

    if (ids.length > 0) {
      this.#used.service?.discard?.(ids).catch(() => {});
    }

    this.#upload.clearFiles();
  }

  get #downloads() {
    return { toasts: toastsAt(this), text: this.#text };
  }

  async #downloadAll(service: UploadService, format: ArchiveFormat): Promise<void> {
    let rows: readonly UploadedFileRow[];

    try {
      rows = rowsOf(await service.list(new AbortController().signal));
    } catch (error) {
      toastsAt(this).error(this.#text('downloadFailed', { error: messageOf(error) }));

      return;
    }

    await downloadArchive(rows, format, this.#downloads);
  }

  async #rename(service: UploadService, { name }: UploadedFileRow): Promise<void> {
    const renamed = await renameByDialog(this.#dialogs, {
      name,
      rename: async (newName) => service.rename?.(name, newName),
      text: this.#text,
    });

    if (renamed !== undefined) {
      toastsAt(this).success(this.#text('renamed', { name: renamed }));
      this.reload();
    }
  }

  async #delete(service: UploadService, rows: readonly UploadedFileRow[]): Promise<void> {
    const names = rows.map((row) => row.name);
    // Keeps the dialog open until the files are deleted.
    using scope = this.#dialogs.scope();

    if (!(await askToDelete(scope, names, this.#text))) {
      return;
    }

    try {
      await Promise.all(names.map((name) => service.delete(name)));
      toastsAt(this).success(this.#text('deleted', { count: names.length }));
    } catch (error) {
      toastsAt(this).error(this.#text('deleteFailed', { error: messageOf(error) }));
    }

    this.#controller?.clearRowSelection();
    this.reload();
  }

  #locale(): string {
    return localeOf(this.#host.i18n);
  }
}

function buttonOf(variant: 'primary' | 'secondary', onClick: () => void): ButtonElement {
  const button = document.createElement(buttonTag()) as ButtonElement;

  button.type = 'button';
  button.variant = variant;
  button.addEventListener('click', onClick);

  return button;
}

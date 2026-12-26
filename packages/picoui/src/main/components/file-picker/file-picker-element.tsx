/** @jsxRuntime classic */
/** @jsx h */
/** @jsxFrag Fragment */
import type { BreadcrumbItem, BreadcrumbNavigateDetail } from '../../api/elements/breadcrumb/breadcrumb-element.js';
import type * as api from '../../api/elements/file-picker/file-picker-element.js';
import type {
  FilePickerColumn,
  FilePickerColumnId,
  FilePickerEntry,
  FilePickerFilter,
  FilePickerLocation,
  FilePickerMode,
  FilePickerPlace,
  FilePickerSelectDetail,
  FilePickerService,
  FilePickerView,
} from '../../api/elements/file-picker/file-picker-element.js';
import type { UploadFunction } from '../../api/elements/file-upload/file-upload-element.js';
import type { NavTreeItem, NavTreeNavigateDetail } from '../../api/elements/nav-tree/nav-tree-element.js';
import { BreadcrumbElement } from '../breadcrumb/breadcrumb-element.js';
import { ButtonElement } from '../button/button-element.js';
import { DialogElement } from '../dialog/dialog-element.js';
import { DialogsController } from '../dialogs/controller/controller.js';
import { FileUploadElement } from '../file-upload/file-upload-element.js';
import { NavTreeElement } from '../nav-tree/nav-tree-element.js';
import { SelectFieldElement } from '../select-field/select-field-element.js';
import { component, createHost } from '../shared/component.js';
import { createRegistry } from '../shared/registry.js';
import { createLocalizer, localeOf } from '../shared/texts.js';
import { withTooltip } from '../shared/tooltip.js';
import { constant } from '../shared/utils.js';
import type { VElement, VNode } from '../shared/vdom/types.js';
import { h } from '../shared/vdom/vdom.js';
import { TextFieldElement } from '../text-field/text-field-element.js';
import { TooltipElement } from '../tooltip/tooltip-element.js';
import type { EntrySort, Localizer } from './entries.js';
import { acceptsEntry, columnsOf, matchesQuery, NAME_COLUMN, sortEntries } from './entries.js';
import type { icons } from './icons.js';
import { filePickerStyles } from './styles.js';

export { FilePickerElement };

const dialogTag = createRegistry('file-picker-dialog', () => class extends DialogElement {});
const buttonTag = createRegistry('file-picker-button', () => class extends ButtonElement {});
const tooltipTag = createRegistry('file-picker-tooltip', () => class extends TooltipElement {});
const textFieldTag = createRegistry('file-picker-text-field', () => class extends TextFieldElement {});
const selectTag = createRegistry('file-picker-select-field', () => class extends SelectFieldElement {});
const navTreeTag = createRegistry('file-picker-nav-tree', () => class extends NavTreeElement {});
const breadcrumbTag = createRegistry('file-picker-breadcrumb', () => class extends BreadcrumbElement {});
const uploadTag = createRegistry('file-picker-upload', () => class extends FileUploadElement {});

// How long the user must rest before a typed text is sent to the service's search.
const SEARCH_DELAY_MS = 250;

const allViews = constant<readonly FilePickerView[]>(['details', 'list', 'icons']);
const allModes = constant<readonly FilePickerMode[]>(['files', 'folders', 'both']);
const defaultColumns = constant<readonly (FilePickerColumnId | FilePickerColumn)[]>(['type', 'size', 'date']);
const noFilters = constant<readonly FilePickerFilter[]>([]);
const noPlaces = constant<readonly FilePickerPlace[]>([]);

const viewTexts = {
  details: 'filePickerViewDetails',
  list: 'filePickerViewList',
  icons: 'filePickerViewIcons',
} as const;

const nameSort: EntrySort = { column: NAME_COLUMN, isDescending: false };

// What a request gave: the entries loaded last (they stay while they are loaded again), or that it failed.
type Listing = {
  readonly status: 'loading' | 'ready' | 'failed';
  readonly entries: readonly FilePickerEntry[];
};

const noListing: Listing = { status: 'ready', entries: [] };

const noLocation: FilePickerLocation = { place: '', folder: null, path: [] };

class FilePickerElement extends component({
  props: {
    open: {
      type: Boolean,
      default: false,
      attr: { reflected: true },
    },
    heading: {
      type: String,
      default: '',
      attr: { reflected: true },
    },
    multiple: {
      type: Boolean,
      default: false,
      attr: { reflected: true },
    },
    mode: {
      type: String,
      default: 'files' as FilePickerMode,
      check: (value) => allModes.includes(value),
      attr: { reflected: true },
    },
    view: {
      type: String,
      default: 'details' as FilePickerView,
      check: (value) => allViews.includes(value),
      attr: { reflected: true },
    },
    views: {
      type: Array,
      default: allViews,
      check: (value) => value.length > 0 && value.every((view) => allViews.includes(view)),
    },
    columns: {
      type: Array,
      default: defaultColumns,
    },
    filters: {
      type: Array,
      default: noFilters,
    },
    places: {
      type: Array,
      default: noPlaces,
    },
    place: {
      type: String,
      default: '',
      attr: { reflected: true },
    },
    preview: {
      type: Boolean,
      default: false,
      attr: { reflected: true },
    },
    service: {
      type: Object,
      default: null as FilePickerService | null,
    },
  },
  styles: filePickerStyles,
  events: {
    select: {
      type: CustomEvent<FilePickerSelectDetail>,
    },
    toggle: {
      type: Event,
    },
  },
}) implements api.FilePickerElement {
  readonly #host = createHost(this, () => this.#render());

  // The dialog of "New folder", over the picker's own.
  readonly #dialogs = new DialogsController(this);

  // Where the picker is, and where it was: Back and Forward move through `#visited`.
  #location = noLocation;

  #visited: readonly FilePickerLocation[] = [];

  #position = 0;

  // The entries of the location.
  #listing: Listing = noListing;

  #loading: AbortController | null = null;

  // What the service's search found for the typed text; `null`: no search of the service runs.
  #found: Listing | null = null;

  #searching: AbortController | null = null;

  #searchTimer: ReturnType<typeof setTimeout> | undefined;

  #query = '';

  #sort = nameSort;

  // The index of the chosen type filter.
  #filter = 0;

  // What is chosen, by id: it stays chosen while the user moves on.
  #selected: ReadonlyMap<string, FilePickerEntry> = new Map();

  // The row with the tab stop.
  #current = '';

  // A new one each time the picker opens or closes: a new file upload, so one that is closed aborts its uploads.
  #session = 0;

  // Whether files still upload: no choice until they are stored.
  #isUploading = false;

  // What the dialog was opened with.
  #shown: { isOpen: boolean; service: FilePickerService | null } = { isOpen: false, service: null };

  #upload: UploadFunction | null = null;

  constructor() {
    super();

    // The places' and the path's `navigate`: the picker moves, the page does not.
    this.shadowRoot!.addEventListener('navigate', (event) => this.#onNavigate(event));

    this.#host.addController({
      hostUpdate: () => this.#sync(),
      hostDisconnected: () => {
        // Off the page nobody waits for the entries; back on it and still open, the picker starts anew.
        this.#abort();
        this.#dialogs.abortAll();
        this.#shown = { isOpen: false, service: null };
      },
    });
  }

  // In the provider's language now.
  readonly #text: Localizer = (key, params) => createLocalizer(this.#host.i18n)(key, params);

  #abort(): void {
    clearTimeout(this.#searchTimer);
    this.#loading?.abort();
    this.#searching?.abort();
    this.#loading = null;
    this.#searching = null;
  }

  // Opening starts anew (the start place, no search, nothing chosen); another service while open likewise.
  #sync(): void {
    const { open: isOpen, service, places } = this;
    const shown = this.#shown;

    if (isOpen === shown.isOpen && (!isOpen || service === shown.service)) {
      return;
    }

    this.#shown = { isOpen, service };
    this.#abort();
    this.#dialogs.abortAll();
    this.#query = '';
    this.#found = null;
    this.#sort = nameSort;
    this.#filter = 0;
    this.#selected = new Map();
    this.#current = '';
    this.#isUploading = false;
    this.#session++;
    this.#upload = isOpen ? this.#uploadBy(service) : null;

    if (isOpen) {
      const place = places.find(({ id }) => id === this.place) ?? places[0];

      this.#location = { place: place?.id ?? '', folder: null, path: [] };
      this.#visited = [this.#location];
      this.#position = 0;
      this.#listing = noListing;
      this.#load();
    }
  }

  // Lists the location's entries. `reveal`: the entry to scroll to then; `focus`: whether the list takes the focus
  // (the user came here from it, and its row is gone).
  #load({ reveal, focus = false }: { reveal?: string; focus?: boolean } = {}): void {
    const service = this.#shown.service;
    const loading = new AbortController();

    this.#loading?.abort();
    this.#loading = loading;

    if (service === null) {
      this.#listing = noListing;

      return;
    }

    this.#listing = { status: 'loading', entries: this.#listing.entries };

    service.list({ ...this.#location, signal: loading.signal }).then(
      (entries) => {
        if (!loading.signal.aborted) {
          const listed = new Map(entries.map((entry) => [entry.id, entry]));

          this.#listing = { status: 'ready', entries };
          // What is chosen as the service has it now.
          this.#selected = new Map([...this.#selected].map(([id, entry]) => [id, listed.get(id) ?? entry]));
          this.#host.requestUpdate();

          void this.#host.updateComplete.then(() => {
            if (reveal !== undefined) {
              this.#rowOf(reveal)?.scrollIntoView({ block: 'nearest' });
            }

            if (focus) {
              this.#focusList();
            }
          });
        }
      },
      (error: unknown) => {
        if (!loading.signal.aborted) {
          // The error itself is the developer's.
          console.error(error);
          this.#listing = { status: 'failed', entries: [] };
          this.#host.requestUpdate();
        }
      },
    );
  }

  // Moves to another place or folder: no search there, its entries loaded. `isStep`: by Back or Forward, so no new
  // entry of what was visited.
  #go(location: FilePickerLocation, { isStep = false, focus = false, current = '' } = {}): void {
    if (!isStep) {
      this.#visited = [...this.#visited.slice(0, this.#position + 1), location];
      this.#position = this.#visited.length - 1;
    }

    this.#abort();
    this.#location = location;
    this.#query = '';
    this.#found = null;
    this.#current = current;
    this.#listing = noListing;
    this.#load({ focus, ...(current === '' ? {} : { reveal: current }) });
    this.#host.requestUpdate();
  }

  #step(by: number, focus = false): void {
    const location = this.#visited[this.#position + by];

    if (location !== undefined) {
      this.#position += by;
      this.#go(location, { isStep: true, focus });
    }
  }

  // To the folder above, with the folder left as the current row.
  #goUp(focus = false): void {
    const { place, path } = this.#location;
    const left = path.at(-1);

    if (left !== undefined) {
      const above = path.slice(0, -1);

      this.#go({ place, folder: above.at(-1)?.id ?? null, path: above }, { focus, current: left.id });
    }
  }

  #openFolder({ id, name }: FilePickerEntry, focus: boolean): void {
    const { place, path } = this.#location;

    this.#go({ place, folder: id, path: [...path, { id, name }] }, { focus });
  }

  #onNavigate(event: Event): void {
    const source = event.target as Element;
    const { place, path } = this.#location;

    event.preventDefault();
    event.stopPropagation();

    if (source.classList.contains('places')) {
      this.#go({ place: (event as CustomEvent<NavTreeNavigateDetail>).detail.id, folder: null, path: [] });
    } else if (source.classList.contains('path')) {
      const above = path.slice(0, Number((event as CustomEvent<BreadcrumbNavigateDetail>).detail.href));

      this.#go({ place, folder: above.at(-1)?.id ?? null, path: above });
    }
  }

  // A typed text: the service's search after a rest, else the names of the entries shown, at once.
  #onSearch(query: string): void {
    const service = this.#shown.service;

    this.#query = query;
    this.#host.requestUpdate();

    if (service?.search === undefined) {
      return;
    }

    clearTimeout(this.#searchTimer);
    this.#searching?.abort();

    if (query.trim() === '') {
      this.#found = null;

      return;
    }

    this.#found = { status: 'loading', entries: this.#found?.entries ?? [] };
    this.#searchTimer = setTimeout(() => this.#search(service, query.trim()), SEARCH_DELAY_MS);
  }

  #search(service: FilePickerService, query: string): void {
    const searching = new AbortController();

    this.#searching = searching;

    service.search?.({ ...this.#location, query, signal: searching.signal }).then(
      (entries) => {
        if (!searching.signal.aborted) {
          this.#found = { status: 'ready', entries };
          this.#host.requestUpdate();
        }
      },
      (error: unknown) => {
        if (!searching.signal.aborted) {
          console.error(error);
          this.#found = { status: 'failed', entries: [] };
          this.#host.requestUpdate();
        }
      },
    );
  }

  // What uploads a file into the folder shown: once it is stored, it is chosen, and the entries are listed again,
  // with it in view. No upload where only folders are chosen.
  #uploadBy(service: FilePickerService | null): UploadFunction | null {
    const upload = service?.upload;
    const session = this.#session;

    if (upload === undefined || this.mode === 'folders') {
      return null;
    }

    return async ({ file, signal, onProgress }) => {
      const location = this.#location;
      const id = await upload({ ...location, file, signal, onProgress });

      if (session === this.#session) {
        const entry: FilePickerEntry = { id, kind: 'file', name: file.name, size: file.size };

        this.#selected = new Map([...(this.multiple ? this.#selected : []), [id, entry]]);

        if (location === this.#location) {
          this.#current = id;
          this.#load({ reveal: id });
        }

        this.#host.requestUpdate();
      }

      return id;
    };
  }

  async #newFolder(): Promise<void> {
    const text = this.#text;
    const location = this.#location;
    const createFolder = this.#shown.service?.createFolder;

    const answer = await this.#dialogs.prompt({
      title: text('filePickerNewFolder', null),
      label: text('filePickerNewFolderName', null),
      required: true,
      buttons: { confirm: text('filePickerNewFolderCreate', null) },
    });

    if (answer.canceled || createFolder === undefined) {
      return;
    }

    try {
      const id = await createFolder({ ...location, name: answer.value.trim() });

      if (location === this.#location) {
        this.#current = id;
        this.#load({ reveal: id });
        this.#host.requestUpdate();
      }
    } catch (error) {
      await this.#dialogs.error({ content: error instanceof Error ? error.message : String(error) });
    }
  }

  #columns(): readonly FilePickerColumn[] {
    return columnsOf(this.columns, this.#text, localeOf(this.#host.i18n));
  }

  // What the list is made of: the location's entries, or what the service's search found.
  #source(): Listing {
    return this.#found ?? this.#listing;
  }

  // The entries shown: those the type filter lets through and, without a search of the service, those with the
  // typed words in their names; in the chosen order.
  #entries(): readonly FilePickerEntry[] {
    const accept = this.filters[this.#filter]?.accept ?? '';
    const query = this.#found === null ? this.#query.trim() : '';

    const entries = this.#source().entries.filter((entry) =>
      acceptsEntry(entry, accept) && (query === '' || matchesQuery(entry, query))
    );

    return sortEntries(entries, this.#sort, this.#columns(), localeOf(this.#host.i18n));
  }

  #rows(): HTMLElement[] {
    return [...this.shadowRoot!.querySelectorAll<HTMLElement>('.row')];
  }

  #rowOf(id: string): HTMLElement | undefined {
    return this.#rows().find((row) => row.dataset.id === id);
  }

  // The focus on the row with the tab stop; without rows, on their place.
  #focusList(): void {
    const target = this.shadowRoot!.querySelector<HTMLElement>('.row[tabindex="0"]')
      ?? this.shadowRoot!.querySelector<HTMLElement>('.entries');

    target?.focus();
  }

  #canChoose({ kind }: FilePickerEntry): boolean {
    return this.mode === 'both' || (this.mode === 'folders') === (kind === 'folder');
  }

  // A click: the entry is the chosen one; with `multiple` it is chosen too, or no longer.
  #pick(entry: FilePickerEntry): void {
    this.#current = entry.id;
    this.#host.requestUpdate();

    if (!this.#canChoose(entry)) {
      return;
    }

    const selected = new Map(this.multiple ? this.#selected : []);

    if (this.multiple && this.#selected.has(entry.id)) {
      selected.delete(entry.id);
    } else {
      selected.set(entry.id, entry);
    }

    this.#selected = selected;
  }

  // A double click, Enter: a folder is opened, a file chosen and confirmed (with `multiple` only chosen).
  #activate(entry: FilePickerEntry, isKey: boolean): void {
    if (entry.kind === 'folder') {
      this.#openFolder(entry, true);
    } else if (!this.multiple) {
      if (isKey) {
        this.#pick(entry);
      }

      this.#confirm();
    } else if (isKey) {
      this.#pick(entry);
    }
  }

  // What Choose gives: the chosen entries; where folders are chosen and none is, the folder shown.
  #chosen(): readonly FilePickerEntry[] {
    const shown = this.#location.path.at(-1);

    return this.#selected.size === 0 && this.mode === 'folders' && shown !== undefined
      ? [{ id: shown.id, kind: 'folder', name: shown.name }]
      : [...this.#selected.values()];
  }

  // Closes the picker, then tells what was chosen.
  #confirm(): void {
    const entries = this.#chosen();
    const location = this.#location;

    if (entries.length === 0 || this.#isUploading) {
      return;
    }

    this.#close();
    this.dispatchEvent(new CustomEvent<FilePickerSelectDetail>('select', { detail: { entries, location } }));
  }

  // Ends what was open at once, not with the next render: opened again in the same task, the picker starts anew.
  #close(): void {
    this.open = false;
    this.#sync();
  }

  // The tiles in a row of the icons: an arrow up or down moves by as many.
  #tilesPerRow(): number {
    const rows = this.#rows();
    const top = rows[0]?.offsetTop;

    return Math.max(1, rows.filter((row) => row.offsetTop === top).length);
  }

  #onKeyDown(event: KeyboardEvent, entry: FilePickerEntry): void {
    const entries = this.#entries();
    const index = entries.findIndex(({ id }) => id === entry.id);
    const isIcons = this.view === 'icons';
    const perRow = isIcons ? this.#tilesPerRow() : 1;
    const steps: Readonly<Record<string, number>> = {
      ArrowUp: index - perRow,
      ArrowDown: index + perRow,
      Home: 0,
      End: entries.length - 1,
      ...(isIcons && { ArrowLeft: index - 1, ArrowRight: index + 1 }),
    };
    const target = entries[steps[event.key] ?? -1];

    if (event.key === ' ') {
      this.#pick(entry);
    } else if (event.key === 'Enter') {
      this.#activate(entry, true);
    } else if (event.key === 'Backspace') {
      this.#goUp(true);
    } else if (target !== undefined) {
      this.#current = target.id;
      this.#host.requestUpdate();
      this.#rowOf(target.id)?.focus();
    } else if (!(event.key in steps)) {
      return;
    }

    event.preventDefault();
  }

  // The dialog opened or closed, also by the user (Escape, its close button).
  #onToggle(event: Event): void {
    const dialog = event.currentTarget as DialogElement;

    if (event.target === dialog) {
      this.open = dialog.open;
      this.dispatchEvent(new Event('toggle'));
    }
  }

  #render(): VElement {
    const text = this.#text;
    const { multiple, heading, mode, places, preview } = this;
    const entries = this.#entries();
    const columns = this.#columns();
    // The tab stop: the row focused last, else the first chosen one, else the first.
    const current = entries.find(({ id }) => id === this.#current)
      ?? entries.find(({ id }) => this.#selected.has(id))
      ?? entries[0];
    const ownHeading = mode === 'folders'
      ? 'filePickerHeadingFolder'
      : multiple
      ? 'filePickerHeadingMany'
      : 'filePickerHeadingOne';

    const counts = [
      this.#source().status === 'ready' ? text('filePickerItemCount', { count: entries.length }) : '',
      this.#selected.size === 0 ? '' : text('filePickerSelectedCount', { count: this.#selected.size }),
    ].filter((part) => part !== '');

    return h(
      dialogTag(),
      {
        class: 'dialog',
        part: 'dialog',
        open: this.#shown.isOpen,
        heading: heading === '' ? text(ownHeading, null) : heading,
        width: places.length > 0 || preview ? 'extraWide' : 'wide',
        ontoggle: (event: Event) => this.#onToggle(event),
      },
      // What the fields inside tell stays inside: the picker's own events are `select` and `toggle`.
      <div
        class="content"
        oninput={(event: Event) => event.stopPropagation()}
        onchange={(event: Event) => event.stopPropagation()}
      >
        {this.#toolbar(current)}
        <div class="body">
          {places.length === 0 ? null : (
            <nav class="side" part="places" aria-label={text('filePickerPlaces', null)}>
              {h(navTreeTag(), {
                class: 'places',
                density: 'compact',
                items: this.#placeItems(),
                active: this.#location.place,
              })}
            </nav>
          )}
          <div class="main">
            {this.#entriesView(entries, columns, current)}
            {this.#upload === null ? null : h(uploadTag(), {
              key: `upload-${this.#session}`,
              class: 'upload',
              part: 'upload',
              multiple,
              accept: this.filters[this.#filter]?.accept ?? '',
              density: 'compact',
              removeDone: true,
              upload: this.#upload,
              onchange: (event: Event) => {
                const upload = event.currentTarget as FileUploadElement;

                this.#isUploading = upload.items.some(({ status }) => status === 'queued' || status === 'uploading');
                this.#host.requestUpdate();
              },
            })}
          </div>
          {preview ? this.#preview(current, columns) : null}
        </div>
        <div class="bottom">
          <div class="status" role="status">{counts.join(' · ')}</div>
          {this.filters.length < 2 ? null : h(selectTag(), {
            class: 'filter',
            label: text('filePickerFilter', null),
            // Always one of them: no clear button.
            required: true,
            options: this.filters.map(({ label }, index) => ({ value: String(index), label })),
            value: String(this.#filter),
            onchange: (event: Event) => {
              this.#filter = Number((event.currentTarget as SelectFieldElement).value);
              this.#host.requestUpdate();
            },
          })}
        </div>
      </div>,
      h(
        buttonTag(),
        { slot: 'footer', class: 'cancel', type: 'button', onclick: () => this.#close() },
        text('filePickerCancel', null),
      ),
      h(
        buttonTag(),
        {
          slot: 'footer',
          class: 'choose',
          type: 'button',
          variant: 'primary',
          disabled: this.#chosen().length === 0 || this.#isUploading,
          onclick: () => this.#confirm(),
        },
        text('filePickerChoose', null),
      ),
    );
  }

  // The same array while nothing of it changed: the nav tree renders only for a change.
  #placeItemsOf: readonly FilePickerPlace[] = noPlaces;

  #placeItemsMade: readonly NavTreeItem[] = [];

  #placeItems(): readonly NavTreeItem[] {
    if (this.#placeItemsOf !== this.places) {
      this.#placeItemsOf = this.places;
      this.#placeItemsMade = this.places.map(({ id, label, icon, section }) => ({
        id,
        label,
        // A button, never opened: the picker cancels its `navigate`.
        href: '#',
        ...(icon !== undefined && { icon }),
        ...(section !== undefined && { group: section }),
      }));
    }

    return this.#placeItemsMade;
  }

  #toolbar(current: FilePickerEntry | undefined): VNode {
    const text = this.#text;
    const { places, views } = this;
    const { place, path } = this.#location;
    const service = this.#shown.service;
    const root = places.find(({ id }) => id === place)?.label ?? text('filePickerEntries', null);

    const crumbs: readonly BreadcrumbItem[] = [{ label: root }, ...path.map(({ name }) => ({ label: name }))].map(
      (crumb, index) => ({ ...crumb, href: String(index) }),
    );

    return (
      <div class="toolbar" part="toolbar">
        <div class="group">
          {this.#iconButton('back', text('filePickerBack', null), () => this.#step(-1), {
            disabled: this.#position === 0,
          })}
          {this.#iconButton('forward', text('filePickerForward', null), () => this.#step(1), {
            disabled: this.#position >= this.#visited.length - 1,
          })}
          {this.#iconButton('up', text('filePickerUp', null), () => this.#goUp(), { disabled: path.length === 0 })}
        </div>
        {h(breadcrumbTag(), { class: 'path', label: text('filePickerPath', null), items: crumbs })}
        {places.length === 0 ? null : h(selectTag(), {
          class: 'place-select',
          label: text('filePickerPlace', null),
          required: true,
          options: places.map(({ id, label }) => ({ value: id, label })),
          value: place,
          onchange: (event: Event) => {
            this.#go({ place: (event.currentTarget as SelectFieldElement).value, folder: null, path: [] });
          },
        })}
        {h(textFieldTag(), {
          class: 'search',
          label: text('filePickerSearch', null),
          placeholder: text('filePickerSearch', null),
          clearable: true,
          value: this.#query,
          oninput: (event: Event) => this.#onSearch((event.currentTarget as TextFieldElement).value),
          onkeydown: (event: KeyboardEvent) => {
            if (event.key === 'ArrowDown' && current !== undefined) {
              event.preventDefault();
              this.#focusList();
            }
          },
        })}
        <div class="group">
          {service?.createFolder === undefined
            ? null
            : this.#iconButton('newFolder', text('filePickerNewFolder', null), () => void this.#newFolder())}
          {views.length < 2
            ? null
            : views.map((view) =>
              this.#iconButton(view, text(viewTexts[view], null), () => this.view = view, {
                pressed: view === this.view,
              })
            )}
        </div>
      </div>
    );
  }

  // A subtle button of only a glyph, named by its tooltip.
  #iconButton(
    icon: keyof typeof icons,
    label: string,
    onclick: () => void,
    { disabled = false, pressed }: { disabled?: boolean; pressed?: boolean } = {},
  ): VElement {
    return withTooltip(
      tooltipTag(),
      label,
      h(
        buttonTag(),
        {
          key: icon,
          class: 'icon-button',
          type: 'button',
          variant: 'subtle',
          disabled,
          'data-action': icon,
          'aria-label': label,
          'aria-pressed': pressed === undefined ? undefined : String(pressed),
          'data-pressed': pressed === true ? '' : undefined,
          onclick,
        },
        <span class="glyph" data-icon={icon} aria-hidden="true" />,
      ),
    );
  }

  #entriesView(
    entries: readonly FilePickerEntry[],
    columns: readonly FilePickerColumn[],
    current: FilePickerEntry | undefined,
  ): VNode {
    const text = this.#text;
    const view = this.views.includes(this.view) ? this.view : (this.views[0] ?? 'details');
    const isDetails = view === 'details';
    const shownColumns = isDetails ? columns : [];

    return (
      <div
        class="entries"
        part="entries"
        data-view={view}
        tabindex="-1"
        // As many tracks as columns: only known at run time.
        style={isDetails ? `grid-template-columns: auto auto minmax(10em, 1fr) repeat(${columns.length}, auto)` : ''}
      >
        {isDetails
          ? (
            <div class="header">
              {this.#sortButton(NAME_COLUMN, text('filePickerColumnName', null), undefined)}
              {columns.map(({ id, label, align }) => this.#sortButton(id, label, align))}
            </div>
          )
          : null}
        <ul
          class="list"
          role="listbox"
          aria-label={text('filePickerEntries', null)}
          aria-multiselectable={this.multiple ? 'true' : undefined}
        >
          {entries.length === 0
            ? this.#message()
            : entries.map((entry) => this.#row(entry, shownColumns, entry === current))}
        </ul>
      </div>
    );
  }

  // A column's header: a click sorts by it, a second one the other way round.
  #sortButton(id: string, label: string, align: 'start' | 'end' | undefined): VNode {
    const { column, isDescending } = this.#sort;
    const isSorted = column === id;

    return (
      <button
        key={id}
        class="sort"
        type="button"
        data-column={id}
        data-align={align}
        data-sorted={isSorted ? (isDescending ? 'descending' : 'ascending') : undefined}
        aria-label={this.#text('filePickerSortBy', { column: label })}
        onclick={() => {
          this.#sort = { column: id, isDescending: isSorted && !isDescending };
          this.#host.requestUpdate();
        }}
      >
        {label}
        {isSorted ? <span class="glyph" data-icon="sorted" aria-hidden="true" /> : null}
      </button>
    );
  }

  #row(entry: FilePickerEntry, columns: readonly FilePickerColumn[], isCurrent: boolean): VNode {
    return (
      <li
        key={entry.id}
        class="row"
        part="entry"
        role="option"
        data-id={entry.id}
        data-kind={entry.kind}
        aria-selected={this.#selected.has(entry.id) ? 'true' : 'false'}
        aria-disabled={this.#canChoose(entry) || entry.kind === 'folder' ? undefined : 'true'}
        tabindex={isCurrent ? '0' : '-1'}
        onclick={() => this.#pick(entry)}
        ondblclick={() => this.#activate(entry, false)}
        onkeydown={(event: KeyboardEvent) => this.#onKeyDown(event, entry)}
      >
        <span class="mark" aria-hidden="true" />
        {pictureOf(entry)}
        <span class="name">{entry.name}</span>
        {columns.map(({ id, value, align }) => <span key={id} class="cell" data-align={align}>{value(entry)}</span>)}
      </li>
    );
  }

  // Why there are no rows; assistive tech hears it as the list's one entry, which cannot be chosen.
  #message(): VNode {
    const text = this.#text;
    const { status, entries } = this.#source();

    if (status === 'failed') {
      return (
        <li class="message" role="option" aria-disabled="true" aria-selected="false" data-error="">
          {text('filePickerLoadError', null)}
          {h(
            buttonTag(),
            { class: 'retry', type: 'button', variant: 'link', onclick: () => this.#retry() },
            text('filePickerRetry', null),
          )}
        </li>
      );
    }

    const isSearch = this.#query.trim() !== '' || entries.length > 0;
    const key = status === 'loading'
      ? 'filePickerLoading'
      : isSearch
      ? 'filePickerNoMatches'
      : 'filePickerEmpty';

    return <li class="message" role="option" aria-disabled="true" aria-selected="false">{text(key, null)}</li>;
  }

  #retry(): void {
    if (this.#found === null) {
      this.#load();
    } else {
      this.#onSearch(this.#query);
    }

    this.#host.requestUpdate();
  }

  // The pane of the entry with the tab stop: its picture, its name, and what its columns say.
  #preview(entry: FilePickerEntry | undefined, columns: readonly FilePickerColumn[]): VNode {
    const text = this.#text;

    if (entry === undefined) {
      return (
        <aside class="preview" part="preview" aria-label={text('filePickerPreview', null)}>
          <span class="preview-empty">{text('filePickerPreviewEmpty', null)}</span>
        </aside>
      );
    }

    const facts = columns.map(({ id, label, value }) => ({ id, label, value: value(entry) })).filter(({ value }) =>
      value !== ''
    );

    return (
      <aside class="preview" part="preview" aria-label={text('filePickerPreview', null)}>
        {pictureOf(entry)}
        <span class="preview-name">{entry.name}</span>
        <dl class="facts">
          {facts.flatMap(({ id, label, value }) => [<dt key={`${id}-label`}>{label}</dt>, <dd key={id}>{value}</dd>])}
        </dl>
      </aside>
    );
  }
}

// An entry's picture: its thumbnail, else the icon of its kind.
function pictureOf({ kind, thumbnail }: FilePickerEntry): VNode {
  return thumbnail === undefined
    ? <span class="icon" data-kind={kind} aria-hidden="true" />
    : <img class="thumbnail" src={thumbnail} alt="" loading="lazy" />;
}

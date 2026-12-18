import type {
  FileItem,
  FileUploadDensity,
  FileUploadDropzonePosition,
  UiParams,
  UiTextKey,
  UploadFunction,
} from '../../index.js';
import { ButtonElement } from '../button/button-element.js';
import type { FaceHost, FormValidity } from '../shared/component.js';
import { createHost, faceComponent } from '../shared/component.js';
import { createRegistry } from '../shared/registry.js';
import { createLocalizer, localeOf } from '../shared/texts.js';
import { constant } from '../shared/utils.js';
import { createIcon } from './icons.js';
import { createPreviewUrl } from './preview.js';
import type { StoreOptions } from './store.js';
import { DEFAULT_MAX_PARALLEL, FileUploadStore } from './store.js';
import { fileUploadStyles } from './styles.js';
import type { Action, Limits, Localizer } from './view.js';
import { actionsOf, actionTexts, formatSize, hintsOf, invalidityOf, statusIconOf, statusTextOf } from './view.js';

export { FileUploadElement };

type Row = {
  readonly li: HTMLLIElement;
  readonly file: File;
  readonly thumbnail: HTMLElement;
  readonly size: HTMLElement;
  readonly progress: HTMLProgressElement;
  readonly status: HTMLElement;
  readonly actions: HTMLElement;
  item: FileItem | undefined;
  preview: string | undefined;
};

type FileUploadValues = {
  upload: UploadFunction | null;
  accept: string;
  maxFiles: number;
  maxFileSize: number;
  maxParallel: number;
  multiple: boolean;
  manualUpload: boolean;
  previews: boolean;
  removeDone: boolean;
  density: FileUploadDensity;
  dropzonePosition: FileUploadDropzonePosition;
  name: string;
  label: string;
  error: string;
  required: boolean;
  disabled: boolean;
};

type FileUploadEvents = {
  change: Event;
};

// `removeDone`: how long a done file stays in the list, and how long it fades out (ms; the stylesheet's
// `.row[data-leaving]`).
const REMOVE_DONE_DELAY = 2000;

const LEAVE_TIME = 300;

// On hover, a tooltip appears only after this delay (ms), so a pointer passing over the buttons shows none.
const TOOLTIP_DELAY = 500;

const densities = constant(['compact', 'normal', 'comfortable'] as const satisfies readonly FileUploadDensity[]);

const dropzonePositions = constant(['top', 'bottom'] as const satisfies readonly FileUploadDropzonePosition[]);

// Its buttons are this package's, under an internal tag.
const buttonTag = createRegistry('file-upload-button', () => class extends ButtonElement {});

// What, when changed, shows in every row and in the drop line: the options and the texts.
type Look = readonly unknown[];

/**
 * A file upload: a drop area with "Browse", the list of files with their progress, status and actions, and the
 * uploads (the app's `upload` function per file, a few at a time). A form field (`name`, `required`, validity); its
 * value is the results of the uploaded files. Its theme and texts are its provider's, like every field's; a change of
 * the provider applies in place (the files and their uploads stay).
 *
 * The app registers it under a tag of its choice:
 * ```ts
 * customElements.define('app-file-upload', FileUploadElement);
 * ```
 */
class FileUploadElement extends faceComponent<FileUploadValues, FileUploadEvents>({
  description: 'A file upload: a drop area, the list of files with their progress, and their uploads. A form field.',
  props: {
    upload: {
      type: Function,
      default: null as UploadFunction | null,
      description: 'Uploads one file; files wait as queued while it is `null`.',
    },
    accept: {
      type: String,
      default: '',
      attr: { reflected: true },
      description: 'The allowed types, like a file input\'s: `.pdf, image/*`; `\'\'` allows all.',
    },
    maxFiles: {
      type: Number,
      default: Infinity,
      check: (value) => value === Infinity || (Number.isInteger(value) && value >= 0),
      attr: { reflected: true },
      description: 'At most this many files in the list (rejected ones do not count); `Infinity`: no limit.',
    },
    maxFileSize: {
      type: Number,
      default: Infinity,
      check: (value) => value === Infinity || (Number.isInteger(value) && value >= 0),
      attr: { reflected: true },
      description: 'At most this many bytes per file; `Infinity`: no limit.',
    },
    maxParallel: {
      type: Number,
      default: DEFAULT_MAX_PARALLEL,
      check: (value) => Number.isInteger(value) && value >= 1,
      attr: { reflected: true },
      description: 'How many uploads run at a time, at least 1.',
    },
    multiple: {
      type: Boolean,
      default: false,
      attr: { reflected: true },
      description: 'Several files; without it a new file replaces the current one.',
    },
    manualUpload: {
      type: Boolean,
      default: false,
      attr: { reflected: true },
      description: 'Files wait as ready until the user starts them.',
    },
    previews: {
      type: Boolean,
      default: false,
      attr: { reflected: true },
      description: 'Thumbnails of images, which open large.',
    },
    removeDone: {
      type: Boolean,
      default: false,
      attr: { reflected: true },
      description: 'Uploaded files leave the list by themselves after a moment (the app shows them elsewhere).',
    },
    density: {
      type: String,
      default: 'normal' as FileUploadDensity,
      check: (value) => densities.includes(value),
      attr: { reflected: true },
      description: 'The vertical room of the rows and the drop line.',
    },
    dropzonePosition: {
      type: String,
      default: 'bottom' as FileUploadDropzonePosition,
      check: (value) => dropzonePositions.includes(value),
      attr: { reflected: true },
      description: 'The drop line below the list or above it.',
    },
    name: {
      type: String,
      default: '',
      attr: { reflected: true },
      description: 'The name of the results in the form\'s data; `\'\'` submits nothing.',
    },
    label: {
      type: String,
      default: '',
      attr: { reflected: true },
      description: 'Its own label above it; none when empty.',
    },
    error: {
      type: String,
      default: '',
      attr: { reflected: true },
      description:
        'An error of the app\'s form, shown below it at once; none when empty. Its first error: it makes it invalid.',
    },
    required: {
      type: Boolean,
      default: false,
      attr: { reflected: true },
      description: 'Invalid until a file is uploaded.',
    },
    disabled: {
      type: Boolean,
      default: false,
      attr: { reflected: true },
      description: 'Whether it is off: nothing can be added or changed, not submitted, not validated.',
    },
  },
  styles: fileUploadStyles,
  accessors: {
    items: {
      type: Array,
      description: 'The list of files, a new array on every change (read only).',
    },
  },
  slots: {
    icon: 'The icon of the drop area.',
    prompt: 'The text of the drop area, before "Browse".',
    limits: 'The hints in the drop area (the allowed types, sizes, count).',
    label: 'Its own label above it; the `label` attribute by default.',
    error: 'An error text below it; the `error` attribute by default.',
  },
  parts: {
    'label': 'Its own label.',
    'error': 'The error text below the frame.',
    'root': 'The frame around the drop area and the list.',
    'dropzone': 'The drop area with its icon, text and "Browse".',
    'browse-button': 'The "Browse" button.',
    'limits': 'The hints in the drop area.',
    'upload-all-button': '"Upload all" (with `manual-upload`).',
    'clear-button': '"Clear": empties the list (running uploads are aborted).',
    'list': 'The list of files.',
    'row': 'A file\'s row; also `row-<status>`, e.g. `row-error`.',
    'thumbnail': 'The preview of an image, or the status icon.',
    'name': 'The file\'s name.',
    'size': 'The file\'s size.',
    'progress': 'The progress bar.',
    'status': 'The status text.',
    'actions': 'The row\'s buttons.',
    'action-button': 'A button of a row (upload, stop, retry, remove).',
    'tooltip': 'The tooltip of the buttons.',
  },
  events: {
    change: {
      type: Event,
      description:
        'The list changed (a file added or removed, its progress or status); read `items`. Bubbles, like `<input>`\'s.',
    },
  },
}) {
  readonly #store = new FileUploadStore({
    upload: null,
    accept: '',
    maxFiles: Infinity,
    maxFileSize: Infinity,
    maxParallel: DEFAULT_MAX_PARALLEL,
    multiple: false,
    manualUpload: false,
    disabled: false,
  });

  readonly #host: FaceHost = createHost(this, undefined, () => this.#validity(), () => this.#formValue());

  #texts: Localizer = localizerOf(undefined);

  // What the drop line and the rows showed last (`Look`): only a change of it renders every row again.
  #look: Look = [];

  readonly #rows = new Map<string, Row>();

  // `removeDone`: a timer per done file, until it leaves the list.
  readonly #removals = new Map<string, ReturnType<typeof setTimeout>>();

  readonly #root: HTMLElement;

  readonly #input: HTMLInputElement;

  readonly #browse: ButtonElement;

  readonly #limits: HTMLElement;

  readonly #hints: HTMLElement;

  readonly #prompt: HTMLElement;

  readonly #uploadAllLabel: Text;

  readonly #limitsSlot: HTMLSlotElement;

  readonly #listHeader: HTMLElement;

  readonly #uploadAll: ButtonElement;

  readonly #clear: ButtonElement;

  readonly #list: HTMLUListElement;

  readonly #tooltip: HTMLElement;

  #tooltipAnchor: HTMLElement | undefined;

  #tooltipTimer: ReturnType<typeof setTimeout> | undefined;

  readonly #dialog: HTMLDialogElement;

  readonly #dialogImage: HTMLImageElement;

  readonly #dialogClose: HTMLButtonElement;

  #dialogRow: Row | undefined;

  #dragDepth = 0;

  readonly #label: HTMLElement;

  readonly #labelText: Text;

  readonly #labelSlot: HTMLSlotElement;

  readonly #error: HTMLElement;

  readonly #errorText: Text;

  readonly #errorSlot: HTMLSlotElement;

  // Set by the `invalid` event (a submit, `reportValidity()`), until the element is valid again: then its own message
  // is shown, in place of the browser's bubble.
  #showInvalid = false;

  #customValidity = '';

  constructor() {
    super();

    // A group: a `<label>` of the element, `aria-label` or its own label names all of it.
    this.#host.internals.role = 'group';

    this.#labelText = document.createTextNode('');
    this.#labelSlot = create('slot', { name: 'label' }, [this.#labelText]);
    this.#label = create('div', { class: 'label', part: 'label', hidden: '' }, [this.#labelSlot]);
    this.#errorText = document.createTextNode('');
    this.#errorSlot = create('slot', { name: 'error' }, [this.#errorText]);
    this.#error = create('div', { class: 'error', part: 'error', role: 'alert', hidden: '' }, [this.#errorSlot]);
    this.#input = create('input', { type: 'file', hidden: '' });
    this.#browse = button({ class: 'browse', part: 'browse-button' });
    this.#prompt = create('span');
    this.#uploadAllLabel = document.createTextNode('');
    this.#hints = create('span');
    this.#limitsSlot = create('slot', { name: 'limits' }, [this.#hints]);
    this.#limits = create('div', { class: 'limits', part: 'limits' }, [this.#limitsSlot]);

    const dropzone = create('div', { class: 'dropzone', part: 'dropzone' }, [
      create('slot', { name: 'icon' }, [createIcon('drop', 16, 'drop-icon')]),
      create('div', { class: 'prompt' }, [
        create('slot', { name: 'prompt' }, [this.#prompt]),
        this.#browse,
      ]),
      this.#limits,
      this.#input,
    ]);

    this.#uploadAll = button({ class: 'upload-all', part: 'upload-all-button' }, [
      createIcon('upload', 16),
      this.#uploadAllLabel,
    ]);
    this.#clear = button({ class: 'clear', part: 'clear-button' });
    this.#listHeader = create('div', { class: 'list-header', hidden: '' }, [this.#clear, this.#uploadAll]);
    this.#list = create('ul', { class: 'list', part: 'list', hidden: '' });
    this.#root = create('div', { class: 'root', part: 'root' }, [dropzone, this.#listHeader, this.#list]);
    this.#tooltip = create('div', { class: 'tooltip', part: 'tooltip', popover: 'manual', role: 'tooltip' });
    this.#dialogImage = create('img', { alt: '' });
    this.#dialogClose = create('button', { type: 'button', class: 'icon-button dialog-close' }, [
      createIcon('cancel', 16),
    ]);
    this.#dialog = create('dialog', { class: 'preview-dialog' }, [this.#dialogImage, this.#dialogClose]);

    // The host made the shadow root for the element's stylesheet.
    this.shadowRoot!.append(this.#label, this.#root, this.#error, this.#tooltip, this.#dialog);

    this.#store.subscribe(() => {
      this.#render(false);
      this.#scheduleRemovals();
      // The form value and the validity at once, the error text with the next update.
      this.#host.requestUpdate();
      this.dispatchEvent(new Event('change', { bubbles: true }));
    });

    this.#browse.addEventListener('click', () => this.#input.click());
    this.#uploadAll.addEventListener('click', () => this.#store.startAll());

    // The button goes away with the files: the focus moves to "Browse".
    this.#clear.addEventListener('click', () => {
      focus(this.#browse);
      this.#store.clear();
    });

    this.#input.addEventListener('change', () => {
      this.#store.addFiles([...(this.#input.files ?? [])]);
      // Lets the same file be chosen again.
      this.#input.value = '';
    });

    // The `input` event of a file input is composed: it would leave the shadow DOM.
    this.#input.addEventListener('input', (event) => event.stopPropagation());
    this.#limitsSlot.addEventListener('slotchange', () => this.#renderLimits());
    this.#listenToLabels();
    this.#listenToErrors();
    this.#listenToDrops();
    this.#listenToDialog();

    this.shadowRoot!.addEventListener('keydown', (event) => {
      if (event instanceof KeyboardEvent && event.key === 'Escape') {
        this.#hideTooltip();
      }
    });

    this.#host.addController({
      hostUpdate: () => this.#update(),
      hostDisconnected: () => this.#disconnected(),
    });
  }

  /** The list of files, a new array on every change. */
  get items(): readonly FileItem[] {
    return this.#store.getItems();
  }

  /** Like `<input>`'s; `''` clears it. Its message wins over the element's own. */
  setCustomValidity(message: string): void {
    this.#customValidity = message;
    this.#host.requestUpdate();
  }

  // `form.reset()`: every upload is aborted and the list is emptied.
  override formResetCallback(): void {
    super.formResetCallback();
    this.#store.clear();
  }

  // Our own `disabled`, or a disabled `<fieldset>` around it.
  #isDisabled(): boolean {
    return this.disabled || this.#host.formDisabled;
  }

  #storeOptions(): StoreOptions {
    return {
      upload: this.upload,
      accept: this.accept,
      maxFiles: this.maxFiles,
      maxFileSize: this.maxFileSize,
      maxParallel: this.maxParallel,
      multiple: this.multiple,
      manualUpload: this.manualUpload,
      disabled: this.#isDisabled(),
    };
  }

  #currentLimits(): Limits {
    return { accept: this.accept, maxFiles: this.maxFiles, maxFileSize: this.maxFileSize };
  }

  // Each change of its props, its provider's or its store's. The rows and the drop line again only when what they show
  // changed (an option, the language): a file's progress renders its own row only.
  #update(): void {
    const texts = localizerOf(this.#host.i18n);

    const look: Look = [
      ...Object.values(this.#storeOptions()),
      this.previews,
      localeOf(this.#host.i18n),
      // A new translation in the same locale.
      texts.text('fileUploadBrowse', null),
    ];

    this.#root.dataset['density'] = this.density;
    this.#root.dataset['dropzonePosition'] = this.dropzonePosition;

    if (look.length !== this.#look.length || look.some((value, index) => !Object.is(value, this.#look[index]))) {
      this.#look = look;
      this.#texts = texts;
      this.#input.accept = this.accept;
      this.#input.multiple = this.multiple;
      this.#root.toggleAttribute('inert', this.#isDisabled());

      if (this.#isDisabled()) {
        this.#closePreview();
      }

      this.#renderTexts();
      this.#renderLimits();
      this.#store.setOptions(this.#storeOptions());
      this.#render(true);
    }

    this.#renderLabel();
    this.#renderError();
    this.#scheduleRemovals();
  }

  // Moving the element disconnects and connects it again in the same task. Only an element that stays disconnected is
  // really removed: then its uploads are aborted and its previews released.
  #disconnected(): void {
    queueMicrotask(() => {
      if (!this.isConnected) {
        this.#hideTooltip();
        this.#closePreview();
        this.#store.dispose();
        this.#cancelRemovals();

        for (const row of this.#rows.values()) {
          this.#renderThumbnail(row);
        }
      }
    });
  }

  // The results of the uploaded files, one entry each under `name`.
  #formValue(): FormData | null {
    const name = this.name;
    const results = this.#store.getItems().flatMap((item) =>
      item.status === 'done' && item.result !== undefined ? [item.result] : []
    );

    if (name === '' || results.length === 0) {
      return null;
    }

    const value = new FormData();

    for (const result of results) {
      value.append(name, result);
    }

    return value;
  }

  // The app's error first (like every field's), then a message of `setCustomValidity`, like on an `<input>`. Failed and
  // unfinished files are `badInput`. The browser skips a disabled element itself.
  #validity(): FormValidity | undefined {
    const invalidity = invalidityOf(this.#store.getItems(), this.required);
    const custom = this.#appError() || this.#customValidity;

    if (invalidity === undefined && custom === '') {
      return undefined;
    }

    return {
      flags: {
        valueMissing: invalidity === 'fileUploadValidationRequired',
        badInput: invalidity === 'fileUploadValidationFailed' || invalidity === 'fileUploadValidationPending',
        customError: custom !== '',
      },
      message: custom || (invalidity === undefined ? '' : localizerOf(this.#host.i18n).text(invalidity, null)),
    };
  }

  // The texts outside the rows.
  #renderTexts(): void {
    const { text } = this.#texts;

    this.#browse.textContent = text('fileUploadBrowse', null);
    this.#prompt.textContent = text('fileUploadDropHint', null);
    this.#uploadAllLabel.data = text('fileUploadUploadAll', null);
    this.#clear.textContent = text('fileUploadClear', null);
    this.#list.setAttribute('aria-label', text('fileUploadFileList', null));
    this.#dialogClose.setAttribute('aria-label', text('fileUploadClosePreview', null));
  }

  // The whole element is the drop target, also the list.
  #listenToDrops(): void {
    const area = this.#root;

    area.addEventListener('dragenter', (event) => {
      event.preventDefault();
      this.#dragDepth++;
      area.toggleAttribute('data-dragging', true);
    });

    area.addEventListener('dragover', (event) => event.preventDefault());

    area.addEventListener('dragleave', () => {
      this.#dragDepth = Math.max(0, this.#dragDepth - 1);
      area.toggleAttribute('data-dragging', this.#dragDepth > 0);
    });

    area.addEventListener('drop', (event) => {
      event.preventDefault();
      this.#dragDepth = 0;
      area.removeAttribute('data-dragging');
      this.#store.addFiles([...(event.dataTransfer?.files ?? [])]);
    });
  }

  // A click on its own label, or on a `<label>` of the element, focuses "Browse". The click on a `<label>` arrives as a
  // click on the element itself (a click inside comes from the shadow DOM). The content of the `label` slot is watched,
  // because its text is the name of the group.
  #listenToLabels(): void {
    this.#label.addEventListener('click', () => focus(this.#browse));

    this.addEventListener('click', (event) => {
      if (event.composedPath()[0] === this) {
        focus(this.#browse);
      }
    });

    this.#labelSlot.addEventListener('slotchange', () => this.#host.requestUpdate());

    new MutationObserver(() => this.#host.requestUpdate()).observe(this, {
      childList: true,
      subtree: true,
      characterData: true,
    });
  }

  // Its own label: the content of the `label` slot, else the `label` attribute. Shown only when there is one, and then
  // it names the group. Without it, a `<label>` of the element or `aria-label` does.
  #renderLabel(): void {
    const slotted = this.#labelSlot.assignedNodes();
    const text = (slotted.length > 0 ? slotted.map((node) => node.textContent ?? '').join('') : this.label).trim();

    this.#labelText.data = this.label;
    this.#label.hidden = slotted.length === 0 && text === '';
    this.#host.internals.ariaLabel = text === '' ? null : text;
  }

  // The error text: the app's (the `error` slot, else the `error` attribute), shown at once, else its own message after
  // an `invalid` event. The browser's bubble is suppressed (the event is
  // canceled), so the message is shown here, below the frame, which gets the danger color. Focus is not moved (the
  // text is always visible), like any control whose app handles `invalid` itself.
  #listenToErrors(): void {
    this.addEventListener('invalid', (event) => {
      event.preventDefault();
      this.#showInvalid = true;
      this.#host.requestUpdate();
    });

    this.#errorSlot.addEventListener('slotchange', () => this.#host.requestUpdate());
  }

  // The app's error: the `error` slot's text, else the `error` attribute.
  #appError(): string {
    const slotted = this.#errorSlot.assignedNodes();

    return (slotted.length > 0 ? slotted.map((node) => node.textContent ?? '').join('') : this.error).trim();
  }

  #renderError(): void {
    const appText = this.#appError();
    const validity = this.#validity();

    // Valid again: its own message goes until the next `invalid` event.
    if (validity === undefined) {
      this.#showInvalid = false;
    }

    const text = appText !== '' ? appText : this.#showInvalid ? (validity?.message ?? '') : '';

    // Its own message goes into the text node (the default content of the slot), when the app has none.
    this.#errorText.data = appText === '' && text !== '' ? text : this.error;
    this.#error.hidden = text === '';
    this.#host.internals.ariaInvalid = text === '' ? null : 'true';
    this.#root.toggleAttribute('data-invalid', text !== '');
  }

  // The hints are the default content of the `limits` slot. The area is hidden when there is nothing to show.
  #renderLimits(): void {
    const hints = hintsOf(this.#currentLimits(), this.#texts);

    this.#hints.textContent = hints.join(' · ');
    this.#limits.hidden = hints.length === 0 && this.#limitsSlot.assignedNodes().length === 0;
  }

  // Brings the list up to date. Rows whose item did not change are skipped, unless `all` is set (after an option
  // changed, e.g. a limit that a status text shows).
  #render(all: boolean): void {
    const items = this.#store.getItems();
    const limits = this.#currentLimits();
    const focused = this.shadowRoot?.activeElement;
    const ids = new Set(items.map((item) => item.id));
    let lostFocusAt: number | undefined;

    const children = [...this.#list.children];

    for (const [id, row] of this.#rows) {
      if (!ids.has(id)) {
        if (focused instanceof Node && row.li.contains(focused)) {
          lostFocusAt = children.indexOf(row.li);
        }

        this.#removeRow(id, row);
      }
    }

    items.forEach((item, index) => {
      const row = this.#rows.get(item.id) ?? this.#createRow(item.id, item.file);
      const current = this.#list.children[index];

      if (current !== row.li) {
        this.#list.insertBefore(row.li, current ?? null);
      }

      this.#updateRow(row, item, limits, all);
    });

    this.#list.hidden = items.length === 0;
    this.#listHeader.hidden = items.length === 0;
    this.#uploadAll.hidden = !items.some((item) => item.status === 'ready');

    // The focused row went away: the focus moves to the row that took its place, or the one before, or "Browse".
    if (lostFocusAt !== undefined) {
      const rows = [...this.#list.children];
      const next = rows[Math.min(lostFocusAt, rows.length - 1)]?.querySelector<HTMLElement>('button, [data-action]');

      focus(next ?? this.#browse);
    }
  }

  #createRow(id: string, file: File): Row {
    const thumbnail = create('div', { class: 'thumbnail', part: 'thumbnail' });
    const progress = create('progress', { class: 'progress', part: 'progress', max: '1', 'aria-label': file.name });
    const status = create('span', { class: 'status', part: 'status' });
    const size = create('span', { class: 'size', part: 'size' });
    const actions = create('div', { class: 'actions', part: 'actions' });

    const li = create('li', { class: 'row' }, [
      thumbnail,
      create('div', { class: 'info' }, [
        create('div', { class: 'name-line' }, [
          create('span', { class: 'name', part: 'name' }, [file.name]),
          size,
        ]),
        create('div', { class: 'progress-line' }, [progress, status]),
      ]),
      actions,
    ]);

    const row: Row = { li, file, thumbnail, size, progress, status, actions, item: undefined, preview: undefined };

    this.#rows.set(id, row);

    return row;
  }

  #updateRow(row: Row, item: FileItem, limits: Limits, all: boolean): void {
    const previous = row.item;

    if (previous === item && !all) {
      return;
    }

    row.item = item;
    row.li.setAttribute('data-status', item.status);
    row.li.setAttribute('part', `row row-${item.status}`);
    row.status.textContent = statusTextOf(item, limits, this.#texts);
    row.progress.hidden = item.status !== 'uploading';
    row.progress.value = item.progress;

    if (previous?.status !== item.status) {
      this.#renderActions(row, item);
    } else if (all) {
      this.#renderActionLabels(row);
    }

    if (previous === undefined || all) {
      row.size.textContent = this.#texts.formatSize(row.file.size);
      this.#renderPreviewLabel(row);
    }

    this.#renderThumbnail(row);
  }

  #renderActions(row: Row, item: FileItem): void {
    const focused = this.shadowRoot?.activeElement;
    const hadFocus = focused instanceof Node && row.actions.contains(focused);

    if (this.#tooltipAnchor !== undefined && row.actions.contains(this.#tooltipAnchor)) {
      this.#hideTooltip();
    }

    row.actions.replaceChildren(...actionsOf(item.status).map((action) => this.#createAction(action, item.id)));

    // The buttons of the new status replace the clicked one: the focus stays in the row.
    if (hadFocus) {
      const first = row.actions.querySelector<HTMLElement>('[data-action]');

      if (first !== null) {
        focus(first);
      }
    }
  }

  // Only the labels, so the buttons (and the focus) stay.
  #renderActionLabels(row: Row): void {
    for (const each of row.actions.querySelectorAll<HTMLElement>('[data-action]')) {
      const action = each.dataset['action'];

      if (isAction(action)) {
        this.#setLabel(each, this.#texts.text(actionTexts[action], null));
      }
    }
  }

  #createAction(action: Action, id: string): ButtonElement {
    const each = button({
      'class': 'action-button',
      'part': 'action-button',
      'variant': 'subtle',
      'data-action': action,
      'aria-label': this.#texts.text(actionTexts[action], null),
    }, [createIcon(action, 16)]);

    const run = {
      upload: this.#store.start,
      cancel: this.#store.cancel,
      stop: this.#store.cancel,
      retry: this.#store.retry,
      remove: this.#store.remove,
    } as const satisfies Record<Action, (id: string) => void>;

    each.addEventListener('click', () => run[action](id));
    this.#addTooltip(each);

    return each;
  }

  // The accessible name of an icon button, also in its tooltip while that is shown.
  #setLabel(target: HTMLElement, label: string): void {
    target.setAttribute('aria-label', label);

    if (target === this.#tooltipAnchor) {
      this.#tooltip.textContent = label;
    }
  }

  // Shown on hover and on the focus from the keyboard. `focusin` and `focusout`: a button of the package has its
  // native button in its own shadow root.
  #addTooltip(target: HTMLElement): void {
    target.addEventListener('pointerenter', () => this.#showTooltip(target, TOOLTIP_DELAY));
    target.addEventListener('pointerleave', () => this.#hideTooltip());

    // Only for keyboard focus: a click, or the focus coming back after the dialog, shows none.
    target.addEventListener('focusin', () => {
      if (isFocusVisible(target)) {
        this.#showTooltip(target);
      }
    });

    target.addEventListener('focusout', () => this.#hideTooltip());
  }

  // An image preview while `previews` is on and the element is on the page, otherwise the icon of the status.
  #renderThumbnail(row: Row): void {
    const wanted = this.previews && this.isConnected && row.item !== undefined;

    if (wanted && row.preview === undefined && row.item !== undefined) {
      row.preview = createPreviewUrl(row.item.file);

      if (row.preview !== undefined) {
        row.thumbnail.replaceChildren(this.#createPreviewButton(row, row.preview));
      }
    }

    if (!wanted && row.preview !== undefined) {
      if (this.#tooltipAnchor !== undefined && row.thumbnail.contains(this.#tooltipAnchor)) {
        this.#hideTooltip();
      }

      if (this.#dialogRow === row) {
        this.#closePreview();
      }

      URL.revokeObjectURL(row.preview);
      row.preview = undefined;
    }

    const icon = statusIconOf(row.item?.status ?? 'ready');

    if (row.preview !== undefined) {
      this.#renderBadge(row, icon === 'spinner' ? 'pulse' : icon === 'file' ? undefined : icon);
    } else if (row.thumbnail.firstElementChild?.getAttribute('data-icon') !== icon) {
      row.thumbnail.replaceChildren(createIcon(icon, 16));
    }
  }

  // A preview is a button that opens it large in a dialog.
  #createPreviewButton(row: Row, url: string): HTMLButtonElement {
    const preview = create('button', { type: 'button', class: 'preview-button' }, [
      create('img', { src: url, alt: '' }),
    ]);

    preview.addEventListener('click', () => this.#openPreview(row));
    this.#addTooltip(preview);
    this.#setLabel(preview, this.#texts.text('fileUploadShowPreview', null));

    return preview;
  }

  #renderPreviewLabel(row: Row): void {
    const preview = row.thumbnail.querySelector<HTMLElement>('.preview-button');

    if (preview !== null) {
      this.#setLabel(preview, this.#texts.text('fileUploadShowPreview', null));
    }
  }

  // The dialog closes with Escape, its close button and a click next to the image, each time animated. Closing a modal
  // dialog moves the focus back to the thumbnail.
  #listenToDialog(): void {
    this.#dialogClose.addEventListener('click', () => this.#closePreview(true));
    this.#addTooltip(this.#dialogClose);

    this.#dialog.addEventListener('click', (event) => {
      if (event.target === this.#dialog) {
        this.#closePreview(true);
      }
    });

    // Escape: instead of the native close (at once), the animated one.
    this.#dialog.addEventListener('cancel', (event) => {
      event.preventDefault();
      this.#closePreview(true);
    });

    // The image stays while the dialog fades out. The next preview replaces it. Only the tooltip of the close button:
    // the one of the thumbnail (focused again) may be shown already.
    this.#dialog.addEventListener('close', () => {
      if (this.#tooltipAnchor !== undefined && this.#dialog.contains(this.#tooltipAnchor)) {
        this.#hideTooltip();
      }

      this.#dialogRow = undefined;
    });
  }

  #openPreview(row: Row): void {
    if (row.preview === undefined) {
      return;
    }

    this.#hideTooltip();
    this.#dialogRow = row;
    this.#dialogImage.src = row.preview;
    this.#dialog.setAttribute('aria-label', row.file.name);

    try {
      this.#dialog.showModal();
    } catch {
      // Not on the page (any more): nothing to show.
      this.#dialogRow = undefined;
    }
  }

  // Animated: the dialog fades out first (`data-closing`, see the CSS) and is closed when that has ended. Without
  // animations (reduced motion, no Web Animations API) it closes at once. Closes that the user did not ask for (e.g.
  // the row went away) are never animated.
  #closePreview(animated = false): void {
    const dialog = this.#dialog;

    if (!dialog.open) {
      return;
    }

    if (!animated) {
      dialog.removeAttribute('data-closing');
      dialog.close();

      return;
    }

    if (dialog.hasAttribute('data-closing')) {
      return;
    }

    dialog.toggleAttribute('data-closing', true);

    // Reading the animations applies the new style first, so the transitions it starts are included.
    const animations = typeof dialog.getAnimations === 'function' ? dialog.getAnimations() : [];

    if (animations.length === 0) {
      this.#closePreview();

      return;
    }

    void Promise.allSettled(animations.map((animation) => animation.finished)).then(() => {
      if (dialog.hasAttribute('data-closing')) {
        dialog.removeAttribute('data-closing');
        dialog.close();
      }
    });
  }

  // The status on a preview: a small badge in its corner. A pulsing dot while uploading, a checkmark or a warning mark
  // for the result, else none.
  #renderBadge(row: Row, badge: 'pulse' | 'done' | 'warning' | undefined): void {
    const current = row.thumbnail.querySelector('.badge');

    if ((current?.getAttribute('data-badge') ?? undefined) === badge) {
      return;
    }

    current?.remove();

    if (badge !== undefined) {
      const children = badge === 'pulse' ? [] : [createIcon(badge, 8)];

      row.thumbnail.append(create('span', { class: 'badge', 'data-badge': badge }, children));
    }
  }

  // `removeDone`: a done file stays for a moment (`REMOVE_DONE_DELAY`), then fades out (`data-leaving`,
  // `LEAVE_TIME`) and leaves the list, like a click on its remove button. Only while on the page; switched off, the
  // waiting ones stay.
  #scheduleRemovals(): void {
    const items = this.#store.getItems();
    const done = new Set(
      this.removeDone && this.isConnected
        ? items.filter((item) => item.status === 'done').map((item) => item.id)
        : [],
    );

    for (const [id, timer] of this.#removals) {
      if (!done.has(id)) {
        clearTimeout(timer);
        this.#removals.delete(id);
        this.#rows.get(id)?.li.removeAttribute('data-leaving');
      }
    }

    for (const id of done) {
      if (!this.#removals.has(id)) {
        this.#removals.set(
          id,
          setTimeout(() => {
            this.#rows.get(id)?.li.setAttribute('data-leaving', '');
            this.#removals.set(
              id,
              setTimeout(() => {
                this.#removals.delete(id);
                this.#store.remove(id);
              }, LEAVE_TIME),
            );
          }, REMOVE_DONE_DELAY),
        );
      }
    }
  }

  #cancelRemovals(): void {
    for (const [id, timer] of this.#removals) {
      clearTimeout(timer);
      this.#rows.get(id)?.li.removeAttribute('data-leaving');
    }

    this.#removals.clear();
  }

  #removeRow(id: string, row: Row): void {
    if (this.#tooltipAnchor !== undefined && row.li.contains(this.#tooltipAnchor)) {
      this.#hideTooltip();
    }

    if (this.#dialogRow === row) {
      this.#closePreview();
    }

    if (row.preview !== undefined) {
      URL.revokeObjectURL(row.preview);
    }

    row.li.remove();
    this.#rows.delete(id);
  }

  // After the delay (hover), or at once (keyboard focus).
  #showTooltip(target: HTMLElement, delay = 0): void {
    this.#hideTooltip();

    if (delay > 0) {
      this.#tooltipTimer = setTimeout(() => {
        this.#tooltipTimer = undefined;

        if (target.isConnected) {
          this.#showTooltip(target);
        }
      }, delay);

      return;
    }

    this.#tooltipAnchor = target;
    target.toggleAttribute('data-tooltip-anchor', true);
    this.#tooltip.textContent = target.getAttribute('aria-label');

    try {
      this.#tooltip.showPopover();
    } catch {
      // Not on the page (any more): nothing to show.
    }
  }

  #hideTooltip(): void {
    clearTimeout(this.#tooltipTimer);
    this.#tooltipTimer = undefined;
    this.#tooltipAnchor?.removeAttribute('data-tooltip-anchor');
    this.#tooltipAnchor = undefined;

    try {
      this.#tooltip.hidePopover();
    } catch {
      // Already hidden.
    }
  }
}

// The package's texts in the adapter's language, and sizes in its locale.
function localizerOf(i18n: Parameters<typeof createLocalizer>[0]): Localizer {
  const text = createLocalizer(i18n);
  const locale = localeOf(i18n);

  return {
    text: <K extends UiTextKey>(key: K, params: UiParams[K]) => text(key, params),
    formatSize: (bytes) => formatSize(bytes, locale),
  };
}

// A button of the package renders its native button with its first update: reading its `shadowRoot` runs that, so a
// button made just now takes the focus too.
function focus(target: HTMLElement): void {
  void target.shadowRoot;
  target.focus();
}

// Whether the focus came from the keyboard: on a button of the package, its native button inside has it.
function isFocusVisible(target: HTMLElement): boolean {
  const focused = target instanceof ButtonElement ? (target.shadowRoot?.activeElement ?? target) : target;

  return focused.matches(':focus-visible');
}

function isAction(value: string | undefined): value is Action {
  return value === 'upload' || value === 'cancel' || value === 'stop' || value === 'retry' || value === 'remove';
}

// A button of the package, which does nothing in a form.
function button(
  attributes: Readonly<Record<string, string>>,
  children: readonly (Node | string)[] = [],
): ButtonElement {
  return create(buttonTag(), { type: 'button', ...attributes }, children) as ButtonElement;
}

// Creates an element with attributes and children.
function create<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attributes?: Readonly<Record<string, string>>,
  children?: readonly (Node | string)[],
): HTMLElementTagNameMap[K];
function create(
  tag: string,
  attributes?: Readonly<Record<string, string>>,
  children?: readonly (Node | string)[],
): HTMLElement;
function create(
  tag: string,
  attributes: Readonly<Record<string, string>> = {},
  children: readonly (Node | string)[] = [],
): HTMLElement {
  const element = document.createElement(tag);

  for (const [name, value] of Object.entries(attributes)) {
    element.setAttribute(name, value);
  }

  element.append(...children);

  return element;
}

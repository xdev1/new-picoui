import type { Extensions } from '@tiptap/core';
import { Editor } from '@tiptap/core';
import { Image } from '@tiptap/extension-image';
import type { StarterKitOptions } from '@tiptap/starter-kit';
import { StarterKit } from '@tiptap/starter-kit';

import { DialogsController } from 'picoui';
import type {
  EventDefinitions,
  FaceComponent,
  FaceHost,
  FieldValidity,
  FieldValues,
  LabelsPlacement,
  PropDefinitions,
} from 'picoui/internal';
import {
  constant,
  createLocalizer as createFieldLocalizer,
  createHost,
  FieldParts,
  fieldProps,
  labelsOfParent,
  noLayout,
  placeholderProp,
  readOnlyProp,
  setAttribute,
  showLabels,
  takeFocus,
  UserInvalid,
} from 'picoui/internal';

import type { ImagePicker, ImageUploader, LinkPicker, RichTextFormat, RichTextImage } from './api.js';
import { ImageUploads, uploadExtension } from './image-uploads.js';
import { askForLink } from './link-dialog.js';
import { applyLink, linkAt } from './links.js';
import { contentOf, isEmptyValue, valueOf } from './text-value.js';
import type { Localizer } from './texts/localizer.js';
import { createLocalizer } from './texts/localizer.js';

export type { EditorEvents, EditorSurface, EditorValues };
export { divOf, EditorController, editorEvents, editorProps };

/** The props every editor has. */
type EditorValues = FieldValues & {
  value: string;
  format: RichTextFormat;
  placeholder: string;
  readOnly: boolean;
  rows: number;
  maxRows: number;
  extensions: Readonly<Extensions>;
  contentStyles: string;
  pickLink: LinkPicker | null;
  pickImage: ImagePicker | null;
  uploadImage: ImageUploader | null;
};

/** The events every editor fires. */
type EditorEvents = {
  input: Event;
  change: Event;
};

/** What an editor has beside the text, to work on it: its toolbar, its menus. */
type EditorSurface = {
  /** What it needs of Tiptap, made for each editor. */
  extensions?: () => Extensions;
  /** After every change of the text, the selection, the focus or a prop. */
  render: (editor: Editor, disabled: boolean) => void;
  /** Alt+F10 in the text: the focus goes into it. */
  focus: () => void;
};

const isLineCount = (value: number) => Number.isInteger(value) && value >= 1;

/** The props table of every editor; an element spreads it and adds its own. */
const editorProps: PropDefinitions<EditorValues> = constant({
  ...fieldProps,
  value: {
    type: String,
    default: '',
    // A text of empty paragraphs is none: so `required` and the app see one empty value.
    normalize: (value) => (isEmptyValue(value) ? '' : value),
    attr: {},
  },
  format: {
    type: String,
    default: 'html',
    check: (value) => value === 'html' || value === 'json',
    attr: { reflected: true },
  },
  placeholder: placeholderProp,
  readOnly: readOnlyProp,
  rows: {
    type: Number,
    default: 4,
    check: isLineCount,
    attr: { reflected: true },
  },
  maxRows: {
    type: Number,
    default: Infinity,
    check: (value) => value === Infinity || isLineCount(value),
    attr: { reflected: true },
  },
  extensions: {
    type: Array,
    default: [],
  },
  contentStyles: {
    type: String,
    default: '',
  },
  pickLink: {
    type: Function,
    default: null,
  },
  pickImage: {
    type: Function,
    default: null,
  },
  uploadImage: {
    type: Function,
    default: null,
  },
});

/** The events every editor fires. */
const editorEvents: EventDefinitions<EditorEvents> = {
  input: {
    type: Event,
  },
  change: {
    type: Event,
  },
};

/**
 * What every editor does, whatever its surface: its shadow DOM (the label, the description, the frame with the text, the
 * message), Tiptap's editor and its value, links and images, the validity, the user-invalid rule. The element keeps it
 * as its `#field`, its props are the element's, and the members that are no props call it.
 */
class EditorController {
  /** Around the text and the surface. */
  readonly frame: HTMLDivElement = divOf({ class: 'frame', part: 'frame' });

  /** Around the text alone; what is placed at a text is in it. */
  readonly text: HTMLDivElement = divOf({ class: 'text' });

  readonly #element: FaceComponent & EditorValues;

  readonly #host: FaceHost;

  readonly #surface: EditorSurface;

  readonly #parts: FieldParts;

  readonly #userInvalid: UserInvalid;

  readonly #dialogs: DialogsController;

  // The app's CSS for the text, after the editor's own.
  #contentSheet: CSSStyleSheet | undefined;

  #contentStyles = '';

  #editor: Editor | null = null;

  #uploads: ImageUploads | null = null;

  // The app's extensions the editor was made with.
  #used: Readonly<Extensions> = [];

  // The value the editor shows.
  #shown = '';

  #shownFormat: RichTextFormat = 'html';

  // Whether the user changed the value since the last `change`.
  #uncommitted = false;

  // While a dialog of the editor or the app is open: the focus is only away for it.
  #picking = false;

  #customMessage = '';

  // `checkValidity()` fires `invalid` too, but shows nothing (like the browser's).
  #quiet = false;

  constructor(element: FaceComponent & EditorValues, surfaceOf: (controller: EditorController) => EditorSurface) {
    this.#element = element;
    this.#host = createHost(element, undefined, () => this.#validity());
    this.#parts = new FieldParts(() => this.#host.theme.errorPlacement);
    this.#userInvalid = new UserInvalid(() => this.#host.internals.form?.noValidate === true);
    this.#dialogs = new DialogsController(element);
    this.#parts.label.id = 'label';
    this.frame.append(this.text);
    this.#surface = surfaceOf(this);
    element.shadowRoot!.append(this.#parts.label, this.#parts.description, this.frame, this.#parts.error);

    // The browser's own events of the text and of a chosen file: the element fires its own.
    this.frame.addEventListener('input', (event) => event.stopPropagation());
    // The label is no control's the browser knows of.
    this.#parts.label.addEventListener('click', () => this.#editor?.commands.focus());

    this.text.addEventListener('keydown', (event) => {
      if (event.key === 'F10' && event.altKey) {
        event.preventDefault();
        this.#surface.focus();
      } else if (event.key.toLowerCase() === 'k' && (event.ctrlKey || event.metaKey) && !event.altKey) {
        // Also for the page: a quick search with the same key stays closed.
        event.preventDefault();
        void this.chooseLink();
      }
    });

    // What is placed at a text goes along with it.
    this.text.addEventListener('scroll', () => this.#host.requestUpdate(), { capture: true });
    element.addEventListener('focusin', () => this.#host.requestUpdate());
    element.addEventListener('focusout', () => this.#left());

    // The field shows its message itself, not the browser's bubble; the first invalid field takes the focus.
    element.addEventListener('invalid', (event) => {
      if (this.#quiet) {
        return;
      }

      event.preventDefault();
      this.#userInvalid.report();
      this.#host.requestUpdate();

      if (this.#editor !== null) {
        takeFocus(this.#editor.view.dom);
      }
    });

    this.#host.addController({
      hostConnected: () => showLabels(this.#host.internals, labelsOfParent(element)),
      hostDisconnected: () => {
        showLabels(this.#host.internals, noLayout);
        // A move takes it out and puts it in again at once: the editor stays.
        queueMicrotask(() => {
          if (!element.isConnected) {
            this.#close();
          }
        });
      },
      hostUpdate: () => this.#render(),
    });
  }

  /** Tiptap's editor; `null` while the element is not in the page. */
  get editor(): Editor | null {
    // Reading the shadow root runs a pending render, which makes the editor.
    return this.#element.shadowRoot === null ? null : this.#editor;
  }

  /** This package's texts. */
  get texts(): Localizer {
    return createLocalizer(this.#host.i18n);
  }

  /** Whether the focus is in the text or the surface. */
  get focused(): boolean {
    return this.#element.shadowRoot?.activeElement != null;
  }

  /** Whether an image has somewhere to come from. */
  get hasImages(): boolean {
    return this.#element.pickImage !== null || this.#element.uploadImage !== null;
  }

  requestUpdate(): void {
    this.#host.requestUpdate();
  }

  setCustomValidity(message: string): void {
    this.#customMessage = String(message);
    this.#host.requestUpdate();
  }

  /** Runs a check that fires `invalid` without showing anything. */
  quietly(check: () => boolean): boolean {
    this.#quiet = true;

    try {
      return check();
    } finally {
      this.#quiet = false;
    }
  }

  reset(): void {
    this.#userInvalid.reset();
    this.#uncommitted = false;
    this.#host.requestUpdate();
  }

  showLabels(placement: LabelsPlacement): void {
    showLabels(this.#host.internals, placement);
  }

  /** Puts an element without content over a part of the text, for a popup that is placed at it. */
  placeAt(anchor: HTMLElement, { view }: Editor, from: number, to: number): void {
    const start = view.coordsAtPos(from);
    const end = view.coordsAtPos(to, -1);
    const box = this.text.getBoundingClientRect();
    const frame = view.dom.getBoundingClientRect();
    // Of more than one line all of the width.
    const isLine = end.top < start.bottom;
    const left = isLine ? Math.min(start.left, end.left) : frame.left;
    const right = isLine ? Math.max(start.right, end.right) : frame.right;
    const inside = (y: number) => Math.min(Math.max(y, frame.top), frame.bottom);
    const top = inside(start.top);

    anchor.style.left = `${left - box.left}px`;
    anchor.style.top = `${top - box.top}px`;
    anchor.style.width = `${right - left}px`;
    anchor.style.height = `${inside(end.bottom) - top}px`;
  }

  /** Runs what may open a dialog; the focus goes back into the text after it, its selection is still there. */
  async pick(choose: (editor: Editor) => unknown): Promise<void> {
    const editor = this.#editor;

    if (editor === null || !editor.isEditable || this.#picking) {
      return;
    }

    this.#picking = true;

    try {
      await choose(editor);
    } catch (error) {
      reportError(error);
    } finally {
      this.#picking = false;
    }

    if (!editor.isDestroyed) {
      editor.commands.focus();
    }
  }

  chooseLink(): Promise<void> {
    return this.pick(async (editor) => {
      const { pickLink } = this.#element;
      const current = linkAt(editor);

      const link = pickLink === null
        ? await askForLink(this.#dialogs, {
          current,
          withText: current === null && editor.state.selection.empty,
          isAllowed: (href) => editor.can().setLink({ href }),
          text: this.texts,
        })
        : await pickLink(current);

      if (link != null && !editor.isDestroyed) {
        applyLink(editor, link);
      }
    });
  }

  chooseImage(): Promise<void> {
    return this.pick(async (editor) => {
      const { pickImage } = this.#element;

      if (pickImage === null) {
        const files = await chosenImages();
        const { uploadImage } = this.#element;

        if (uploadImage !== null && !editor.isDestroyed) {
          this.#uploads?.add(files, uploadImage);
        }

        return;
      }

      const image = await pickImage(imageAt(editor));

      if (image != null && !editor.isDestroyed) {
        editor.commands.setImage({ src: image.src, alt: image.alt ?? '' });
      }
    });
  }

  // The first error and its message, `undefined` when valid. A disabled or read-only field is not validated.
  #validity(): FieldValidity | undefined {
    const { disabled, readOnly, error, required, value } = this.#element;

    if (disabled || this.#host.formDisabled || readOnly) {
      return undefined;
    }

    if (error !== '') {
      return { flags: { customError: true }, message: error, shown: true };
    }

    if (this.#customMessage !== '') {
      return { flags: { customError: true }, message: this.#customMessage };
    }

    if (this.#uploads?.running === true) {
      return { flags: { badInput: true }, message: this.texts('imageUploading', null) };
    }

    if (required && value === '') {
      return { flags: { valueMissing: true }, message: createFieldLocalizer(this.#host.i18n)('valueMissing', null) };
    }

    return undefined;
  }

  // The editor, made anew with other extensions; it has the value.
  #open(): Editor {
    const { extensions, format, value } = this.#element;
    const isSame = extensions.length === this.#used.length
      && extensions.every((extension, index) => extension === this.#used[index]);

    if (this.#editor !== null && isSame) {
      return this.#editor;
    }

    this.#close();

    const uploads = uploadExtension((files, pos) => {
      const { uploadImage } = this.#element;

      if (files.length === 0 || uploadImage === null) {
        return false;
      }

      this.#uploads?.add(files, uploadImage, pos);

      return true;
    });

    const editor = new Editor({
      element: this.text,
      injectCSS: false,
      extensions: allExtensions([...(this.#surface.extensions?.() ?? []), uploads], extensions),
      // JSON is read by the schema, which the extensions make.
      onBeforeCreate: ({ editor: made }) => {
        made.options.content = contentOf(value, format, made.schema);
      },
      onUpdate: () => this.#edited(),
      onTransaction: () => this.#host.requestUpdate(),
    });

    this.#editor = editor;
    this.#used = extensions;
    this.#shown = value;
    this.#shownFormat = format;

    this.#uploads = new ImageUploads(editor, () => this.#host.requestUpdate(), (error) => {
      console.error(error);
      void this.#dialogs.error({ content: this.texts('imageFailed', null) });
    });

    return editor;
  }

  #close(): void {
    this.#uploads?.abort();
    this.#editor?.destroy();
    this.#editor = null;
    this.#uploads = null;
  }

  // The user changed the text, or a tool did.
  #edited(): void {
    if (this.#editor === null) {
      return;
    }

    this.#element.value = valueOf(this.#editor, this.#element.format);
    this.#shown = this.#element.value;
    this.#uncommitted = true;
    this.#userInvalid.edit();
    this.#element.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
  }

  // The focus left the element (not from its text to its surface: that stays in the shadow root).
  #left(): void {
    this.#host.requestUpdate();

    if (this.#picking) {
      return;
    }

    if (this.#uncommitted) {
      this.#uncommitted = false;
      this.#element.dispatchEvent(new Event('change', { bubbles: true }));
    }

    this.#userInvalid.blur();
  }

  #render(): void {
    const { label, description, required, value, format, readOnly } = this.#element;
    const editor = this.#open();
    const validity = this.#validity();
    const isDisabled = this.#element.disabled || this.#host.formDisabled;
    const isMarked = this.#userInvalid.marked(validity);

    this.#parts.render({ label, description, required, message: this.#userInvalid.message(validity) });

    if (value !== this.#shown || format !== this.#shownFormat) {
      const content = contentOf(value, format, editor.schema);

      this.#shown = value;
      this.#shownFormat = format;
      // Not a change by the user, so nothing to undo.
      editor.chain().setMeta('addToHistory', false).setContent(content, { emitUpdate: false }).run();
    }

    if (editor.isEditable !== !(isDisabled || readOnly)) {
      editor.setEditable(!editor.isEditable, false);
    }

    this.frame.toggleAttribute('data-disabled', isDisabled);
    this.frame.toggleAttribute('data-invalid', isMarked);
    this.#renderControl(editor.view.dom, { isDisabled, isMarked });
    this.#surface.render(editor, isDisabled);
    this.#adoptContentStyles();
  }

  #renderControl(control: HTMLElement, { isDisabled, isMarked }: { isDisabled: boolean; isMarked: boolean }): void {
    const { label, placeholder, required, readOnly, rows, maxRows } = this.#element;

    control.id = 'control';
    setAttribute(control, 'part', 'input');
    setAttribute(control, 'role', 'textbox');
    setAttribute(control, 'aria-multiline', 'true');
    setAttribute(control, 'aria-labelledby', label === '' ? null : 'label');
    setAttribute(control, 'aria-label', label === '' ? this.#element.getAttribute('aria-label') : null);
    setAttribute(control, 'aria-placeholder', placeholder === '' ? null : placeholder);
    setAttribute(control, 'aria-describedby', this.#parts.describedBy());
    setAttribute(control, 'aria-required', required ? 'true' : null);
    setAttribute(control, 'aria-invalid', isMarked ? 'true' : null);
    setAttribute(control, 'aria-readonly', readOnly ? 'true' : null);
    setAttribute(control, 'aria-disabled', isDisabled ? 'true' : null);
    setAttribute(control, 'tabindex', isDisabled ? null : '0');
    control.style.minHeight = linesHeight(rows);
    control.style.maxHeight = Number.isFinite(maxRows) ? linesHeight(Math.max(rows, maxRows)) : '';
  }

  #adoptContentStyles(): void {
    const { contentStyles } = this.#element;

    if (contentStyles === this.#contentStyles) {
      return;
    }

    this.#contentStyles = contentStyles;

    if (this.#contentSheet === undefined) {
      this.#contentSheet = new CSSStyleSheet();
      this.#element.shadowRoot!.adoptedStyleSheets.push(this.#contentSheet);
    }

    this.#contentSheet.replaceSync(`.ProseMirror { ${contentStyles} }`);
  }
}

// Tiptap's basic set, the image and the editor's own, then the app's; one of the same name takes the place of ours.
function allExtensions(ours: Extensions, own: Readonly<Extensions>): Extensions {
  const names = new Set(own.map((extension) => extension.name));

  const options: Partial<StarterKitOptions> = {
    // It would add an empty paragraph to the value.
    trailingNode: false,
    link: {
      openOnClick: false,
      defaultProtocol: 'https',
    },
    ...Object.fromEntries([...names].map((name) => [name, false])),
  };

  return [
    StarterKit.configure(options),
    // The address is the app's (`pickImage`, `uploadImage`), so also a `data:` one.
    ...(names.has('image') ? [] : [Image.configure({ allowBase64: true })]),
    ...ours,
    ...own,
  ];
}

// The image the user selected.
function imageAt(editor: Editor): RichTextImage | null {
  if (!editor.isActive('image')) {
    return null;
  }

  const { src, alt } = editor.getAttributes('image');

  return { src: String(src ?? ''), alt: String(alt ?? '') };
}

// The browser's dialog for files.
function chosenImages(): Promise<readonly File[]> {
  const { promise, resolve } = Promise.withResolvers<readonly File[]>();
  const input = document.createElement('input');

  input.type = 'file';
  input.accept = 'image/*';
  input.multiple = true;
  input.addEventListener('change', () => resolve([...(input.files ?? [])]));
  input.addEventListener('cancel', () => resolve([]));
  input.click();

  return promise;
}

// The height of `count` lines with the text's padding.
function linesHeight(count: number): string {
  return `calc(${count}lh + 1em)`;
}

/** A `<div>` with these attributes. */
function divOf(attributes: Readonly<Record<string, string>>): HTMLDivElement {
  const element = document.createElement('div');

  for (const [name, value] of Object.entries(attributes)) {
    element.setAttribute(name, value);
  }

  return element;
}

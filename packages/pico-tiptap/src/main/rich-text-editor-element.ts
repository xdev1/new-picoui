import type { Editor } from '@tiptap/core';

import type { LabelsPlacement } from 'picoui/internal';
import { constant, faceComponent, syncLabels } from 'picoui/internal';

import type { RichTextTool } from './api.js';
import type { EditorSurface } from './editor-controller.js';
import { divOf, EditorController, editorEvents, editorProps } from './editor-controller.js';
import { richTextStyles } from './styles.js';
import { ToolbarView } from './toolbar-view.js';

export { defaultToolbar, RichTextEditorElement };

/** The toolbar of an editor that sets none; `image` shows only where the app can give one. */
const defaultToolbar = constant<readonly RichTextTool[]>([
  'heading',
  '|',
  'bold',
  'italic',
  'underline',
  'strike',
  '|',
  'bulletList',
  'orderedList',
  'blockquote',
  '|',
  'link',
  'image',
  '|',
  'undo',
  'redo',
]);

/**
 * A form field for formatted text with a toolbar, on the editor Tiptap: headings, lists, links, images. Its value is
 * HTML or, with the `format` `json`, Tiptap's document as a JSON text; `''` for a text without content.
 *
 * `pico-tiptap/rich-text-editor` registers it as `<ui-rich-text-editor>`; an app may register it under a tag of its
 * own. Its theme and texts come from the nearest `<ui-app-root>`.
 *
 * Its parts: `label`, `required-mark`, `description`, `frame`, `toolbar`, `input` (the text), `error`. Its events:
 * `input` on every change by the user, `change` when they left the field after one.
 */
class RichTextEditorElement extends faceComponent({
  props: {
    ...editorProps,
    toolbar: {
      type: Array,
      default: defaultToolbar,
    },
  },
  styles: richTextStyles,
  events: editorEvents,
}) {
  readonly #field = new EditorController(this, (field) => this.#surfaceOf(field));

  /** Tiptap's editor, for its commands; `null` while the element is not in the page. */
  get editor(): Editor | null {
    return this.#field.editor;
  }

  /** Focuses the text. */
  override focus(options?: FocusOptions): void {
    // Right after the element came into the page, too: its editor is made with the first render.
    void this.editor;
    super.focus(options);
  }

  /** The value of a new editor and after a form's reset: the attribute `value`. */
  get defaultValue(): string {
    return this.getAttribute('value') ?? '';
  }

  set defaultValue(value: string) {
    this.setAttribute('value', value);
  }

  /** An error of the app (e.g. the server's), shown before the element's own; `''` removes it. */
  setCustomValidity(message: string): void {
    this.#field.setCustomValidity(message);
  }

  /** Whether it is valid; fires `invalid` if not, but shows nothing. */
  override checkValidity(): boolean {
    return this.#field.quietly(() => super.checkValidity());
  }

  override formResetCallback(): void {
    super.formResetCallback();
    this.#field.reset();
  }

  formStateRestoreCallback(state: unknown): void {
    if (typeof state === 'string') {
      this.value = state;
    }
  }

  /** Internal: its form layout's placement of the label changed. */
  [syncLabels](placement: LabelsPlacement): void {
    this.#field.showLabels(placement);
  }

  // The toolbar above the text, and the placeholder in it.
  #surfaceOf(field: EditorController): EditorSurface {
    const toolbar = new ToolbarView(field);
    const placeholder = divOf({ class: 'placeholder', 'aria-hidden': 'true' });

    field.text.append(placeholder);
    field.frame.append(toolbar.element);

    return {
      render: (editor, disabled) => {
        placeholder.textContent = this.placeholder;
        placeholder.hidden = !editor.isEmpty || editor.state.doc.firstChild?.type.name !== 'paragraph';
        toolbar.element.hidden = !toolbar.render(editor, this.toolbar, disabled) || this.readOnly;
      },
      focus: () => toolbar.focus(),
    };
  }
}

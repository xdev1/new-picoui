import type { Editor } from '@tiptap/core';
import { Extension } from '@tiptap/core';
import { Plugin } from '@tiptap/pm/state';
import { Decoration, DecorationSet } from '@tiptap/pm/view';

import type { LabelsPlacement } from 'picoui/internal';
import { constant, faceComponent, syncLabels } from 'picoui/internal';

import type { BlockEditorBlock, RichTextTool } from './api.js';
import { BlockHandle } from './block-handle.js';
import type { EditorSurface } from './editor-controller.js';
import { EditorController, editorEvents, editorProps } from './editor-controller.js';
import { SelectionToolbar } from './selection-toolbar.js';
import { SlashMenu } from './slash-menu.js';
import { blockEditorStyles } from './styles.js';

export { BlockEditorElement, defaultBlocks, defaultSelectionToolbar };

/** The blocks of an editor that sets none; `image` shows only where the app can give one. */
const defaultBlocks = constant<readonly BlockEditorBlock[]>([
  'paragraph',
  'heading1',
  'heading2',
  'heading3',
  'bulletList',
  'orderedList',
  'blockquote',
  'codeBlock',
  'horizontalRule',
  'image',
]);

/** The toolbar above a selected text of an editor that sets none. */
const defaultSelectionToolbar = constant<readonly RichTextTool[]>([
  'bold',
  'italic',
  'underline',
  'strike',
  'code',
  '|',
  'link',
  'clearFormatting',
]);

/**
 * A form field for a longer text made of blocks, on the editor Tiptap: a `/` opens a menu of the blocks, a grip beside
 * each block moves it and opens its menu, a selected text gets a toolbar. Its value is HTML or, with the
 * `format` `json`, Tiptap's document as a JSON text; `''` for a text without content.
 *
 * `pico-tiptap/block-editor` registers it as `<ui-block-editor>`; an app may register it under a tag of its own. Its
 * theme and texts come from the nearest `<ui-app-root>`.
 *
 * Its parts: `label`, `required-mark`, `description`, `frame`, `input` (the text), `handle` (beside a block),
 * `block-menu`, `toolbar` (above a selected text), `error`. Its events: `input` on every change by the user, `change`
 * when they left the field after one.
 */
class BlockEditorElement extends faceComponent({
  props: {
    ...editorProps,
    blocks: {
      type: Array,
      default: defaultBlocks,
    },
    toolbar: {
      type: Array,
      default: defaultSelectionToolbar,
    },
  },
  styles: blockEditorStyles,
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

  #surfaceOf(field: EditorController): EditorSurface {
    const slashMenu = new SlashMenu(field, () => this.blocks);
    const toolbar = new SelectionToolbar(field);

    const handle = new BlockHandle(field, {
      getBlocks: () => this.blocks,
      onAdd: (editor) => slashMenu.open(editor),
    });

    // The placeholder is a decoration, and only a transaction makes those anew.
    let shownPlaceholder = '';

    const extension = Extension.create({
      name: 'blockEditor',
      // Before Tiptap's own keys: Enter chooses in an open menu.
      priority: 1000,
      onTransaction: ({ transaction }) => {
        slashMenu.follow(transaction);
        handle.follow(transaction);
      },
      addKeyboardShortcuts: () => ({
        'Alt-ArrowUp': ({ editor }) => handle.moveByKey(editor, -1),
        'Alt-ArrowDown': ({ editor }) => handle.moveByKey(editor, 1),
      }),
      addProseMirrorPlugins() {
        const { editor } = this;

        return [
          new Plugin({
            props: {
              decorations: () =>
                this.editor.isDestroyed ? null : decorationsOf(editor, {
                  placeholder: shownPlaceholder,
                  hint: field.texts('blockHint', null),
                  draggedPos: handle.draggedPos,
                }),
              handleTextInput: (view, from, _to, text) => {
                slashMenu.typed(view, from, text);

                return false;
              },
              handleKeyDown: (_view, event) => slashMenu.key(editor, event),
            },
          }),
        ];
      },
    });

    return {
      extensions: () => [extension],
      render: (editor) => {
        if (shownPlaceholder !== this.placeholder) {
          shownPlaceholder = this.placeholder;
          editor.view.dispatch(editor.state.tr.setMeta('addToHistory', false));
        }

        handle.render(editor);
        slashMenu.render(editor);
        toolbar.render(editor, this.toolbar);
      },
      focus: () => (toolbar.isOpen ? toolbar : handle).focus(),
    };
  }
}

type Marks = { placeholder: string; hint: string; draggedPos: number | null };

// The placeholder of an empty text, else what an empty line with the cursor may become; and the block the user drags.
function decorationsOf(editor: Editor, { placeholder, hint, draggedPos }: Marks): DecorationSet {
  const { doc, selection } = editor.state;
  const { $from } = selection;
  const decorations: Decoration[] = [];
  const line = $from.parent;
  const isEmptyText = doc.childCount === 1 && doc.firstChild!.type.name === 'paragraph'
    && doc.firstChild!.childCount === 0;

  const say = (pos: number, size: number, text: string) =>
    decorations.push(Decoration.node(pos, pos + size, { class: 'hint', 'data-hint': text }));

  if (isEmptyText && placeholder !== '') {
    say(0, 2, placeholder);
  } else if (
    editor.isEditable && editor.isFocused && selection.empty && $from.depth === 1 && line.childCount === 0
    && line.type.name === 'paragraph'
  ) {
    say($from.before(), line.nodeSize, hint);
  }

  const dragged = draggedPos === null ? null : doc.nodeAt(draggedPos);

  if (draggedPos !== null && dragged !== null) {
    decorations.push(Decoration.node(draggedPos, draggedPos + dragged.nodeSize, { class: 'dragged' }));
  }

  return DecorationSet.create(doc, decorations);
}

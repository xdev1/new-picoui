import type { Editor } from '@tiptap/core';
import { NodeSelection } from '@tiptap/pm/state';

import type { RichTextTool } from './api.js';
import type { EditorController } from './editor-controller.js';
import { divOf } from './editor-controller.js';
import { ToolbarView } from './toolbar-view.js';

export { SelectionToolbar };

/** The toolbar above a selected text, once the user is done selecting it. */
class SelectionToolbar {
  readonly #field: EditorController;

  readonly #toolbar: ToolbarView;

  readonly #anchor = divOf({ class: 'anchor selection-anchor' });

  #isSelecting = false;

  constructor(field: EditorController) {
    this.#field = field;
    this.#toolbar = new ToolbarView(field);
    this.#toolbar.element.popover = 'manual';
    field.text.append(this.#anchor);
    field.frame.append(this.#toolbar.element);

    field.text.addEventListener('pointerdown', () => {
      const done = new AbortController();

      const end = () => {
        done.abort();
        this.#isSelecting = false;
        field.requestUpdate();
      };

      this.#isSelecting = true;
      document.addEventListener('pointerup', end, { signal: done.signal });
      document.addEventListener('pointercancel', end, { signal: done.signal });
    });
  }

  get isOpen(): boolean {
    return this.#toolbar.element.matches(':popover-open');
  }

  focus(): void {
    this.#toolbar.focus();
  }

  render(editor: Editor, tools: readonly RichTextTool[]): void {
    const { selection } = editor.state;

    const isWanted = editor.isEditable
      && !this.#isSelecting
      && this.#field.focused
      && !(selection instanceof NodeSelection)
      && !selection.empty
      && !selection.$from.parent.type.spec.code
      && editor.state.doc.textBetween(selection.from, selection.to).trim() !== '';

    if (isWanted && this.#toolbar.render(editor, tools, false)) {
      this.#field.placeAt(this.#anchor, editor, selection.from, selection.to);
      this.#toolbar.element.showPopover();
    } else {
      this.#toolbar.element.hidePopover();
    }
  }
}

import type { Editor } from '@tiptap/core';

import { h, render } from 'picoui/internal';

import type { RichTextCustomTool, RichTextTool } from './api.js';
import type { EditorController } from './editor-controller.js';
import { divOf } from './editor-controller.js';
import { toolbarOf, toolsOf } from './toolbar.js';

export { ToolbarView };

/** A toolbar in an editor's frame: its tools, and one tab stop with the arrow keys between them. */
class ToolbarView {
  readonly element: HTMLDivElement = divOf({ class: 'toolbar', part: 'toolbar', role: 'toolbar' });

  readonly #field: EditorController;

  // The tool that Tab reaches.
  #tabStop = '';

  constructor(field: EditorController) {
    this.#field = field;
    // The selection stays while a tool is clicked.
    this.element.addEventListener('mousedown', (event) => event.preventDefault());
    this.element.addEventListener('keydown', (event) => this.#move(event));
    this.element.addEventListener('focusin', (event) => this.#keepTabStop(event));
  }

  /** Focuses the tool that was focused last, else the first one. */
  focus(): void {
    this.#tools().find((tool) => !tool.hasAttribute('tabindex'))?.focus();
  }

  /** Whether it has a tool to show. */
  render(editor: Editor, toolbar: readonly RichTextTool[], disabled: boolean): boolean {
    const text = this.#field.texts;
    const tools = toolsOf(toolbar, this.#field.hasImages);
    const ids = tools.flatMap((tool) => (tool === '|' ? [] : [typeof tool === 'string' ? tool : tool.id]));

    if (!ids.includes(this.#tabStop)) {
      this.#tabStop = ids[0] ?? '';
    }

    this.element.setAttribute('aria-label', text('toolbar', null));

    render(
      h(
        'div',
        { style: 'display: contents' },
        toolbarOf(tools, {
          editor,
          text,
          disabled,
          tabStop: this.#tabStop,
          chooseLink: () => void this.#field.chooseLink(),
          chooseImage: () => void this.#field.chooseImage(),
          run: (tool: RichTextCustomTool) => void this.#field.pick((given) => tool.onSelect?.(given)),
        }),
      ),
      this.element,
    );

    return ids.length > 0;
  }

  // The tools the user can reach.
  #tools(): readonly HTMLElement[] {
    return [...this.element.querySelectorAll<HTMLElement>('[data-tool]')]
      .filter((tool) => !tool.hasAttribute('disabled'));
  }

  #move(event: KeyboardEvent): void {
    const tools = this.#tools();
    const index = tools.findIndex((tool) => tool === event.target);

    // Not the keys of an open menu.
    if (index === -1 || !(event.composedPath()[0] instanceof HTMLButtonElement)) {
      return;
    }

    const step = getComputedStyle(this.element).direction === 'rtl' ? -1 : 1;
    const count = tools.length;

    const next = {
      ArrowRight: (index + step + count) % count,
      ArrowLeft: (index - step + count) % count,
      Home: 0,
      End: count - 1,
    }[event.key];

    if (next !== undefined) {
      event.preventDefault();
      tools[next]?.focus();
    } else if (event.key === 'Escape') {
      event.preventDefault();
      this.#field.editor?.view.focus();
    }
  }

  #keepTabStop(event: FocusEvent): void {
    const id = (event.target as HTMLElement).dataset['tool'];

    if (id !== undefined && id !== this.#tabStop) {
      this.#tabStop = id;
      this.#field.requestUpdate();
    }
  }
}

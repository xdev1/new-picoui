import type { Editor } from '@tiptap/core';

import type { MenuEntry } from 'picoui';
import { ButtonElement, MenuButtonElement, TooltipElement } from 'picoui';
import type { VElement } from 'picoui/internal';
import { createRegistry, h, Icon, withTooltip } from 'picoui/internal';

import type { RichTextCustomTool, RichTextTool, RichTextToolName } from './api.js';
import { icons } from './icons.js';
import type { Localizer } from './texts/localizer.js';

export type { ToolbarContext };
export { toolbarOf, toolsOf, tooltipTag };

const buttonTag = createRegistry('rich-text-button', () => class extends ButtonElement {});
const menuButtonTag = createRegistry('rich-text-menu-button', () => class extends MenuButtonElement {});
const tooltipTag = createRegistry('rich-text-tooltip', () => class extends TooltipElement {});

type ButtonToolName = Exclude<RichTextToolName, 'heading'>;

type ToolbarContext = {
  editor: Editor;
  text: Localizer;
  disabled: boolean;
  /** The id of the tool that Tab reaches; the arrow keys go to the others. */
  tabStop: string;
  /** What the field does itself: it asks the app or shows a dialog. */
  chooseLink: () => void;
  chooseImage: () => void;
  /** Runs a tool of the app's. */
  run: (tool: RichTextCustomTool) => void;
};

// What a tool does; without one the field does it (`link`, `image`).
const commands: Readonly<Partial<Record<ButtonToolName, (editor: Editor) => unknown>>> = {
  bold: (editor) => editor.chain().focus().toggleBold().run(),
  italic: (editor) => editor.chain().focus().toggleItalic().run(),
  underline: (editor) => editor.chain().focus().toggleUnderline().run(),
  strike: (editor) => editor.chain().focus().toggleStrike().run(),
  code: (editor) => editor.chain().focus().toggleCode().run(),
  bulletList: (editor) => editor.chain().focus().toggleBulletList().run(),
  orderedList: (editor) => editor.chain().focus().toggleOrderedList().run(),
  blockquote: (editor) => editor.chain().focus().toggleBlockquote().run(),
  codeBlock: (editor) => editor.chain().focus().toggleCodeBlock().run(),
  horizontalRule: (editor) => editor.chain().focus().setHorizontalRule().run(),
  clearFormatting: (editor) => editor.chain().focus().unsetAllMarks().clearNodes().run(),
  undo: (editor) => editor.chain().focus().undo().run(),
  redo: (editor) => editor.chain().focus().redo().run(),
};

// The tools that say whether they apply at the cursor: a mark's or a node's name each, their own.
const toggles: ReadonlySet<ButtonToolName> = new Set([
  'bold',
  'italic',
  'underline',
  'strike',
  'code',
  'bulletList',
  'orderedList',
  'blockquote',
  'codeBlock',
  'link',
]);

const headingLevels = [1, 2, 3] as const;

/** The tools the toolbar shows; separators only between two of them. */
function toolsOf(toolbar: readonly RichTextTool[], withImage: boolean): readonly RichTextTool[] {
  const known = toolbar.filter((tool) =>
    typeof tool === 'object' || tool === '|' || tool === 'heading' || (tool in icons && (tool !== 'image' || withImage))
  );

  return known.filter((tool, index) =>
    tool !== '|' || (index > 0 && known[index - 1] !== '|' && known.slice(index).some((each) => each !== '|'))
  );
}

/** The toolbar's content. */
function toolbarOf(tools: readonly RichTextTool[], context: ToolbarContext): VElement[] {
  return tools.map((tool, index) => {
    if (tool === '|') {
      return h('span', { key: `separator-${index}`, class: 'separator', 'aria-hidden': 'true' });
    }

    if (tool === 'heading') {
      return headingTool(context);
    }

    return typeof tool === 'string' ? ownTool(tool, context) : customTool(tool, context);
  });
}

// What every tool's element has; `data-tool` is its place for the arrow keys.
function toolProps(id: string, { disabled, tabStop }: ToolbarContext) {
  return {
    key: id,
    'data-tool': id,
    variant: 'subtle',
    size: 'small',
    disabled,
    tabindex: id === tabStop ? null : '-1',
  };
}

function headingTool(context: ToolbarContext): VElement {
  const { editor, text } = context;
  const current = headingLevels.find((level) => editor.isActive('heading', { level }));
  const nameOf = (level: number) => text('headingLevel', { level });

  const items: readonly MenuEntry[] = [
    {
      label: text('paragraph', null),
      onSelect: () => editor.chain().focus().setParagraph().run(),
    },
    ...headingLevels.map((level) => ({
      label: nameOf(level),
      onSelect: () => editor.chain().focus().setHeading({ level }).run(),
    })),
  ];

  const label = current === undefined ? text('paragraph', null) : nameOf(current);

  return h(menuButtonTag(), {
    ...toolProps('heading', context),
    class: 'tool-text',
    items,
    'aria-label': `${text('heading', null)}: ${label}`,
  }, label);
}

function ownTool(name: ButtonToolName, context: ToolbarContext): VElement {
  const { editor, text, chooseLink, chooseImage } = context;
  // It keeps the focus when there is nothing left to undo: only its look is disabled.
  const isIdle = (name === 'undo' && !editor.can().undo()) || (name === 'redo' && !editor.can().redo());

  const run = name === 'link' ? chooseLink : name === 'image' ? chooseImage : () => commands[name]?.(editor);

  return withTooltip(
    tooltipTag(),
    text(name, null),
    h(buttonTag(), {
      ...toolProps(name, context),
      class: 'tool',
      type: 'button',
      'aria-label': text(name, null),
      'aria-pressed': toggles.has(name) ? String(editor.isActive(name)) : null,
      'aria-disabled': isIdle ? 'true' : null,
      onclick: () => {
        if (!isIdle) {
          run();
        }
      },
    }, Icon({ class: 'icon', icon: icons[name] })),
  );
}

function customTool(tool: RichTextCustomTool, context: ToolbarContext): VElement {
  const { editor, run } = context;
  const props = toolProps(tool.id, context);
  const isDisabled = context.disabled || tool.isDisabled?.(editor) === true;
  const icon = Icon({ class: 'icon', icon: tool.icon });

  const button = tool.menu === undefined
    ? h(buttonTag(), {
      ...props,
      class: 'tool',
      type: 'button',
      disabled: isDisabled,
      'aria-label': tool.label,
      'aria-pressed': tool.isActive === undefined ? null : String(tool.isActive(editor)),
      onclick: () => run(tool),
    }, icon)
    : h(menuButtonTag(), {
      ...props,
      class: 'tool-menu',
      disabled: isDisabled,
      items: tool.menu(editor),
      'aria-label': tool.label,
    }, icon);

  return withTooltip(tooltipTag(), tool.label, button);
}

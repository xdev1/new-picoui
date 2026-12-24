import { afterEach, describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';

import 'pico-tiptap/block-editor';
import type { BlockEditorElement } from '../main/index.js';

const mount = (value = '', attributes = '') => {
  document.body.innerHTML = `<ui-block-editor label="Page" ${attributes}></ui-block-editor><button>Next</button>`;

  const editor = document.querySelector('ui-block-editor')!;

  editor.value = value;

  return editor;
};

const find = (editor: BlockEditorElement, selector: string) => editor.shadowRoot!.querySelector<HTMLElement>(selector)!;
const textOf = (editor: BlockEditorElement) => find(editor, '.ProseMirror');
const isShown = (editor: BlockEditorElement, selector: string) => find(editor, selector).matches(':popover-open');
const blockNames = (editor: BlockEditorElement) =>
  [...editor.shadowRoot!.querySelectorAll('.slash-block > span:nth-child(2)')].map((name) => name.textContent);
const menuItem = (name: string) => page.getByRole('menuitem', { name, exact: true });

// The cursor in the first text that is this one.
const cursorIn = (editor: BlockEditorElement, text: string) => {
  let place = 0;

  editor.editor!.state.doc.descendants((node, pos) => {
    if (node.text === text) {
      place = pos;
    }
  });
  editor.editor!.view.focus();
  editor.editor!.commands.setTextSelection(place);
};

// The pointer on a block, with the handle beside it (the browser tells of a moved pointer with its next frame).
const pointAt = async (editor: BlockEditorElement, block: Element) => {
  await userEvent.hover(document.querySelector('button')!);
  await userEvent.hover(block);
  await vi.waitFor(() => expect(isBeside(editor, block)).toBe(true));
};

const isBeside = (editor: BlockEditorElement, block: Element) => {
  const handle = find(editor, '.handle');

  return !handle.hidden && Math.abs(handle.getBoundingClientRect().top - block.getBoundingClientRect().top) < 10;
};

// The grip dragged from its block to a height of the window.
const drag = async (editor: BlockEditorElement, y: number, end = 'pointerup') => {
  const grip = find(editor, '.grip');
  const box = grip.getBoundingClientRect();
  const at = (clientY: number) => ({ clientX: box.left + 5, clientY, bubbles: true, composed: true, pointerId: 1 });

  grip.dispatchEvent(new PointerEvent('pointerdown', at(box.top + 5)));
  document.dispatchEvent(new PointerEvent('pointermove', at(y)));
  await new Promise(requestAnimationFrame);
  document.dispatchEvent(new PointerEvent('pointermove', at(y)));
  await new Promise(requestAnimationFrame);
  document.dispatchEvent(
    end === 'pointerup' ? new PointerEvent(end, at(y)) : new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }),
  );
};

afterEach(() => {
  document.body.replaceChildren();
});

describe('the menu of the blocks', () => {
  it('opens with a slash, is narrowed by typing, and makes the block', async () => {
    const editor = mount();

    await userEvent.click(textOf(editor));
    expect(isShown(editor, '.slash')).toBe(false);
    await userEvent.keyboard('/');
    expect(isShown(editor, '.slash')).toBe(true);
    expect(blockNames(editor)).toHaveLength(9);
    expect(textOf(editor).getAttribute('aria-activedescendant')).toBe('block-0');

    await userEvent.keyboard('head');
    expect(blockNames(editor)).toEqual(['Heading 1', 'Heading 2', 'Heading 3']);
    await userEvent.keyboard('{ArrowDown}{Enter}');
    expect(isShown(editor, '.slash')).toBe(false);
    await userEvent.keyboard('Plan');
    expect(editor.value).toBe('<h2>Plan</h2>');
  });

  it('is as high as its blocks, and scrolls only without room for them', async () => {
    const editor = mount();
    const isCut = () => find(editor, '.slash').scrollHeight > find(editor, '.slash').clientHeight;

    editor.pickImage = () => null;

    try {
      await page.viewport(600, 700);
      await userEvent.click(textOf(editor));
      await userEvent.keyboard('/');
      expect(blockNames(editor)).toHaveLength(10);
      expect(isCut()).toBe(false);

      await page.viewport(600, 260);
      await vi.waitFor(() => expect(isCut()).toBe(true));
      expect(find(editor, '.slash').getBoundingClientRect().bottom).toBeLessThanOrEqual(window.innerHeight);
    } finally {
      await page.viewport(414, 896);
    }
  });

  it('finds a block by its short name, and a click chooses it', async () => {
    const editor = mount();

    await userEvent.click(textOf(editor));
    await userEvent.keyboard('/ul');
    expect(blockNames(editor)).toEqual(['Bulleted list']);
    await userEvent.click(find(editor, '.slash-block'));
    await userEvent.keyboard('One');
    expect(editor.value).toBe('<ul><li><p>One</p></li></ul>');
  });

  it('is no more than text after Escape, in a word and without a match', async () => {
    const editor = mount();
    const onKeyDown = vi.fn();

    document.body.addEventListener('keydown', onKeyDown);
    await userEvent.click(textOf(editor));
    await userEvent.keyboard('/{Escape}');
    expect(onKeyDown.mock.lastCall![0].defaultPrevented).toBe(true);
    document.body.removeEventListener('keydown', onKeyDown);
    expect(isShown(editor, '.slash')).toBe(false);
    await userEvent.keyboard(' and/or /xyz{Enter}');
    expect(isShown(editor, '.slash')).toBe(false);
    expect(editor.value).toBe('<p>/ and/or /xyz</p><p></p>');
  });

  it('goes with the focus', async () => {
    const editor = mount();

    await userEvent.click(textOf(editor));
    await userEvent.keyboard('/');
    document.querySelector('button')!.focus();
    await vi.waitFor(() => expect(isShown(editor, '.slash')).toBe(false));
  });

  it('has the blocks the app names, and its own', async () => {
    const editor = mount();

    editor.blocks = ['paragraph', {
      id: 'today',
      label: 'Date',
      icon: 'url("data:,")',
      onSelect: async (given) => {
        await Promise.resolve();
        given.commands.insertContent('June 1');
      },
    }];

    await userEvent.click(textOf(editor));
    await userEvent.keyboard('On /da');
    expect(blockNames(editor)).toEqual(['Date']);
    await userEvent.keyboard('{Enter}');
    await vi.waitFor(() => expect(editor.value).toBe('<p>On June 1</p>'));
  });

  it('has an image where the app can give one', async () => {
    const editor = mount();

    editor.pickImage = () => ({ src: 'data:,', alt: 'A cat' });
    await userEvent.click(textOf(editor));
    await userEvent.keyboard('/image{Enter}');
    await vi.waitFor(() => expect(textOf(editor).querySelector('img')?.alt).toBe('A cat'));
  });
});

describe('the handle', () => {
  const three = '<p>One</p><p>Two</p><p>Three</p>';

  it('is beside the block under the pointer, else the one with the cursor', async () => {
    const editor = mount(three);

    await userEvent.hover(document.querySelector('button')!);
    expect(find(editor, '.handle').hidden).toBe(true);
    await pointAt(editor, textOf(editor).children[2]!);

    cursorIn(editor, 'One');
    await userEvent.keyboard('{ArrowRight}');
    expect(isBeside(editor, textOf(editor).children[0]!)).toBe(true);
  });

  it('adds a block below, with the menu open', async () => {
    const editor = mount(three);

    await pointAt(editor, textOf(editor).children[0]!);
    await userEvent.click(find(editor, '.handle-button'));
    expect(isShown(editor, '.slash')).toBe(true);
    await userEvent.keyboard('h1{Enter}New');
    expect(editor.value).toBe('<p>One</p><h1>New</h1><p>Two</p><p>Three</p>');
  });

  it('has a menu that moves, copies, deletes and changes the block', async () => {
    const editor = mount(three);

    const choose = async (index: number, name: string) => {
      await pointAt(editor, textOf(editor).children[index]!);
      await userEvent.click(find(editor, '.grip'));
      await userEvent.click(menuItem(name));
    };

    await choose(0, 'Move down');
    expect(editor.value).toBe('<p>Two</p><p>One</p><p>Three</p>');
    await choose(2, 'Duplicate');
    expect(editor.value).toBe('<p>Two</p><p>One</p><p>Three</p><p>Three</p>');
    await choose(1, 'Delete');
    expect(editor.value).toBe('<p>Two</p><p>Three</p><p>Three</p>');

    await choose(0, 'Turn into');
    await userEvent.click(page.getByRole('menuitemradio', { name: 'Quote' }));
    expect(editor.value).toBe('<blockquote><p>Two</p></blockquote><p>Three</p><p>Three</p>');
    expect(editor.shadowRoot!.activeElement).toBe(textOf(editor));
  });

  it('is reached with Alt+F10', async () => {
    const editor = mount(three);

    cursorIn(editor, 'Three');
    await userEvent.keyboard('{Alt>}{F10}{/Alt}');
    await expect.element(menuItem('Delete')).toBeVisible();
    await userEvent.click(menuItem('Delete'));
    expect(editor.value).toBe('<p>One</p><p>Two</p>');
  });

  it('deletes the only block', async () => {
    const editor = mount('<h1>One</h1>');

    await pointAt(editor, textOf(editor).children[0]!);
    await userEvent.click(find(editor, '.grip'));
    await userEvent.click(menuItem('Delete'));
    expect(textOf(editor).children).toHaveLength(1);
    expect(textOf(editor).textContent).toBe('');
  });

  it('drags the block, and Escape leaves it where it was', async () => {
    const editor = mount(three);

    await pointAt(editor, textOf(editor).children[2]!);
    await drag(editor, textOf(editor).children[0]!.getBoundingClientRect().top + 2);
    expect(editor.value).toBe('<p>Three</p><p>One</p><p>Two</p>');
    expect(find(editor, '.drop-line').hidden).toBe(true);

    await pointAt(editor, textOf(editor).children[1]!);
    await drag(editor, textOf(editor).children[0]!.getBoundingClientRect().top + 2, 'Escape');
    expect(editor.value).toBe('<p>Three</p><p>One</p><p>Two</p>');
    expect(textOf(editor).querySelector('.dragged')).toBeNull();
  });
});

describe('the keys', () => {
  const move = (key: string) => userEvent.keyboard(`{Alt>}{${key}}{/Alt}`);

  it('move the block with the cursor, which stays in it', async () => {
    const editor = mount('<p>One</p><h2>Two</h2>');

    cursorIn(editor, 'Two');
    await userEvent.keyboard('{End}');
    await vi.waitFor(() => expect(editor.editor!.state.selection.from).toBe(9));
    await move('ArrowUp');
    await move('ArrowUp');
    await userEvent.keyboard('!');
    expect(editor.value).toBe('<h2>Two!</h2><p>One</p>');
  });

  it('move an item in its list, with the items in it', async () => {
    const editor = mount('<ul><li><p>One</p><ul><li><p>In</p></li></ul></li><li><p>Two</p></li></ul><p>End</p>');

    cursorIn(editor, 'One');
    await move('ArrowDown');
    await move('ArrowDown');
    expect(editor.value).toBe(
      '<ul><li><p>Two</p></li><li><p>One</p><ul><li><p>In</p></li></ul></li></ul><p>End</p>',
    );
  });
});

describe('an item', () => {
  it('dragged out of its list is one of its own, and the empty list goes', async () => {
    const editor = mount('<p>Start</p><p>Next</p><ol><li><p>One</p></li></ol>');

    await pointAt(editor, textOf(editor).querySelector('li')!);
    await drag(editor, textOf(editor).children[0]!.getBoundingClientRect().top + 1);
    expect(editor.value).toBe('<ol><li><p>One</p></li></ol><p>Start</p><p>Next</p>');
  });

  it('is changed alone', async () => {
    const editor = mount('<ul><li><p>One</p></li><li><p>Two</p></li></ul>');

    await pointAt(editor, textOf(editor).querySelectorAll('li')[1]!);
    await userEvent.click(find(editor, '.grip'));
    await userEvent.click(menuItem('Turn into'));
    await userEvent.click(page.getByRole('menuitemradio', { name: 'Heading 1' }));
    expect(editor.value).toBe('<ul><li><p>One</p></li></ul><h1>Two</h1>');
  });
});

describe('the toolbar', () => {
  it('shows above a selected text, and formats it', async () => {
    const editor = mount('<p>word</p>');

    cursorIn(editor, 'word');
    expect(isShown(editor, '.toolbar')).toBe(false);
    await userEvent.keyboard('{ControlOrMeta>}a{/ControlOrMeta}');
    await vi.waitFor(() => expect(isShown(editor, '.toolbar')).toBe(true));
    await userEvent.click(find(editor, '[data-tool=bold]'));
    expect(editor.value).toBe('<p><strong>word</strong></p>');
    expect(isShown(editor, '.toolbar')).toBe(true);

    await userEvent.keyboard('{Alt>}{F10}{/Alt}');
    expect(editor.shadowRoot!.activeElement).toBe(find(editor, '[data-tool=bold]'));
    await userEvent.keyboard('{Escape}{ArrowRight}');
    await vi.waitFor(() => expect(isShown(editor, '.toolbar')).toBe(false));
  });
});

describe('the field', () => {
  it('says what an empty line may become, or the placeholder while it is empty', async () => {
    const editor = mount('', 'placeholder="Write…"');
    const hint = () => textOf(editor).querySelector('.hint')?.getAttribute('data-hint');

    expect(hint()).toBe('Write…');
    await userEvent.click(textOf(editor));
    await userEvent.keyboard('a{Enter}');
    expect(hint()).toBe('Type / for blocks');
    document.querySelector('button')!.focus();
    await vi.waitFor(() => expect(hint()).toBeUndefined());
  });

  it('is only text while read-only', async () => {
    const editor = mount('<p>One</p>', 'readonly');

    await userEvent.hover(textOf(editor).children[0]!);
    await new Promise(requestAnimationFrame);
    expect(find(editor, '.handle').hidden).toBe(true);
  });

  it('is in the form\'s data', () => {
    document.body.innerHTML =
      '<form><ui-block-editor name="page" value="<p>One</p>" required></ui-block-editor></form>';

    const form = document.querySelector('form')!;

    expect(new FormData(form).get('page')).toBe('<p>One</p>');
    document.querySelector('ui-block-editor')!.value = '';
    expect(form.checkValidity()).toBe(false);
  });
});

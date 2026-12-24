import { Node } from '@tiptap/core';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';

import type { I18nAdapter } from 'picoui';
import 'picoui/form-layout';

import 'pico-tiptap/rich-text-editor';
import type { RichTextEditorElement } from '../main/index.js';

const mount = (html: string) => {
  document.body.innerHTML = html;

  return document.querySelector('ui-rich-text-editor')!;
};

const textOf = (field: RichTextEditorElement) => field.shadowRoot!.querySelector<HTMLElement>('.ProseMirror')!;
const toolOf = (field: RichTextEditorElement, id: string) =>
  field.shadowRoot!.querySelector<HTMLElement>(`[data-tool='${id}']`)!;
const toolIds = (field: RichTextEditorElement) =>
  [...field.shadowRoot!.querySelectorAll<HTMLElement>('[data-tool]')].map((tool) => tool.dataset['tool']);
const errorOf = (field: RichTextEditorElement) => field.shadowRoot!.querySelector('[part=error]')!.textContent;

const type = async (field: RichTextEditorElement, text: string) => {
  await userEvent.click(textOf(field));
  await userEvent.keyboard(text);
};

// An image of a few pixels.
const image = 'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%224%22 height=%224%22/%3E';
const imageFile = () => new File(['<svg xmlns="http://www.w3.org/2000/svg"/>'], 'a.svg', { type: 'image/svg+xml' });

const paste = (field: RichTextEditorElement, files: readonly File[]) => {
  const clipboardData = new DataTransfer();

  files.forEach((file) => clipboardData.items.add(file));
  textOf(field).dispatchEvent(new ClipboardEvent('paste', { clipboardData, bubbles: true, cancelable: true }));
};

afterEach(() => {
  document.body.replaceChildren();
});

describe('the value', () => {
  it('is the text as HTML, with an input event per change and one change event at the end', async () => {
    const field = mount('<ui-rich-text-editor label="Text"></ui-rich-text-editor><button>Next</button>');
    const events: string[] = [];

    field.addEventListener('input', (event) => events.push(event.type));
    field.addEventListener('change', (event) => events.push(event.type));

    await type(field, 'Hi');
    expect(field.value).toBe('<p>Hi</p>');
    expect(events).toEqual(['input', 'input']);

    await userEvent.click(document.querySelector('button')!);
    expect(events).toEqual(['input', 'input', 'change']);
  });

  it('is empty for a text without content', async () => {
    const field = mount('<ui-rich-text-editor value="<p>a</p>"></ui-rich-text-editor>');

    await type(field, '{End}{Backspace}{Enter}');
    expect(field.value).toBe('');
    field.value = '<p></p>';
    expect(field.value).toBe('');
  });

  it('shows what the app sets, without an event and nothing to undo', () => {
    const field = mount('<ui-rich-text-editor value="<p>One</p>"></ui-rich-text-editor>');
    const onInput = vi.fn();

    field.addEventListener('input', onInput);
    expect(textOf(field).textContent).toBe('One');

    field.value = '<h2>Two</h2>';
    expect(textOf(field).querySelector('h2')!.textContent).toBe('Two');
    expect(field.value).toBe('<h2>Two</h2>');
    expect(field.editor!.can().undo()).toBe(false);
    expect(onInput).not.toHaveBeenCalled();
  });

  it('stays while the field is moved', async () => {
    const field = mount('<ui-rich-text-editor></ui-rich-text-editor><div></div>');

    await type(field, 'a');

    const { editor } = field;

    document.querySelector('div')!.append(field);
    await Promise.resolve();
    expect(field.editor).toBe(editor);

    field.remove();
    await Promise.resolve();
    expect(editor!.isDestroyed).toBe(true);
    expect(field.editor).toBeNull();

    document.body.append(field);
    expect(textOf(field).textContent).toBe('a');
  });
});

describe('the format json', () => {
  const doc = (...content: readonly object[]) => JSON.stringify({ type: 'doc', content });
  const line = (text: string) => ({ type: 'paragraph', content: [{ type: 'text', text }] });

  it('has the document as its value, also in a form and after its reset', async () => {
    const start = doc(line('a'));

    const field = mount(`<form>
      <ui-rich-text-editor name="text" value='${start}' format="json"></ui-rich-text-editor>
    </form>`);

    const form = document.querySelector('form')!;

    expect(textOf(field).innerHTML).toBe('<p>a</p>');
    await type(field, '{End}b');
    expect(field.value).toBe(doc(line('ab')));
    expect(new FormData(form).get('text')).toBe(field.value);

    await userEvent.keyboard('{Backspace}{Backspace}');
    expect(field.value).toBe('');

    form.reset();
    expect(field.value).toBe(start);
    expect(textOf(field).textContent).toBe('a');
  });

  it('may be said after the value, and takes a new value', () => {
    const field = document.createElement('ui-rich-text-editor');

    field.value = doc(line('a'));
    field.format = 'json';
    document.body.append(field);
    expect(textOf(field).innerHTML).toBe('<p>a</p>');

    field.value = doc(line('b'));
    expect(textOf(field).innerHTML).toBe('<p>b</p>');
    expect(field.editor!.can().undo()).toBe(false);

    field.value = doc({ type: 'paragraph' });
    expect(field.value).toBe('');
    expect(textOf(field).textContent).toBe('');
  });

  it('keeps the text of what it does not know', () => {
    const field = mount('<ui-rich-text-editor format="json"></ui-rich-text-editor>');
    const marked = { type: 'text', text: 'c', marks: [{ type: 'glow' }, { type: 'bold' }] };

    field.value = doc(
      { type: 'table', content: [{ type: 'cell', content: [line('a')] }] },
      { type: 'note', content: [{ type: 'text', text: 'b' }] },
      { type: 'paragraph', content: [marked, { type: 'mention' }] },
    );

    expect(textOf(field).innerHTML).toBe('<p>a</p><p>b</p><p><strong>c</strong></p>');
  });

  it('shows an empty text for a value that is no document, and logs it', () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    const field = mount('<ui-rich-text-editor format="json" value="<p>a</p>"></ui-rich-text-editor>');

    expect(textOf(field).textContent).toBe('');
    expect(field.value).toBe('<p>a</p>');
    expect(log).toHaveBeenCalledOnce();
    log.mockRestore();

    expect(() => field.format = 'xml' as 'json').toThrow(RangeError);
  });
});

describe('the form', () => {
  it('gets the value, resets it, and is not submitted without a required one', async () => {
    const field = mount(`<form>
      <ui-rich-text-editor name="text" label="Text" value="<p>a</p>" required></ui-rich-text-editor>
    </form>`);
    const form = document.querySelector('form')!;

    await type(field, '{End}b');
    expect(new FormData(form).get('text')).toBe('<p>ab</p>');

    form.reset();
    expect(field.value).toBe('<p>a</p>');
    expect(textOf(field).textContent).toBe('a');

    field.value = '';
    expect(field.checkValidity()).toBe(false);
    expect(errorOf(field)).toBe('');

    form.requestSubmit();
    expect(errorOf(field)).toBe('Please fill in this field.');
    expect(field.shadowRoot!.activeElement).toBe(textOf(field));
  });

  it('is off in a disabled fieldset, and only shown while read-only', () => {
    const field = mount('<fieldset disabled><ui-rich-text-editor value="<p>a</p>"></ui-rich-text-editor></fieldset>');

    expect(textOf(field).contentEditable).toBe('false');
    expect(toolOf(field, 'bold').hasAttribute('disabled')).toBe(true);

    document.querySelector('fieldset')!.disabled = false;
    expect(textOf(field).contentEditable).toBe('true');

    field.readOnly = true;
    expect(textOf(field).contentEditable).toBe('false');
    expect(field.shadowRoot!.querySelector<HTMLElement>('.toolbar')!.checkVisibility()).toBe(false);
  });

  it('has its label beside it in a form layout', async () => {
    const field = mount(`<ui-form-layout labels="aside" style="width: 40em">
      <ui-rich-text-editor label="Text"></ui-rich-text-editor>
    </ui-form-layout>`);

    const boxOf = (selector: string) => field.shadowRoot!.querySelector(selector)!.getBoundingClientRect();

    await vi.waitFor(() => expect(boxOf('.label').right).toBeLessThan(boxOf('.frame').left));
  });

  it('takes the focus into the text, by its label and by itself', async () => {
    const field = mount('<ui-rich-text-editor label="Text"></ui-rich-text-editor>');

    field.focus();
    expect(field.shadowRoot!.activeElement).toBe(textOf(field));

    field.blur();
    field.shadowRoot!.querySelector('label')!.click();
    await vi.waitFor(() => expect(field.shadowRoot!.activeElement).toBe(textOf(field)));
  });
});

describe('the toolbar', () => {
  it('formats the selected text, and shows what applies', async () => {
    const field = mount('<ui-rich-text-editor value="<p>word</p>"></ui-rich-text-editor>');

    await userEvent.click(textOf(field));
    await userEvent.keyboard('{ControlOrMeta>}a{/ControlOrMeta}');
    await userEvent.click(toolOf(field, 'bold'));

    expect(field.value).toBe('<p><strong>word</strong></p>');
    expect(toolOf(field, 'bold').getAttribute('aria-pressed')).toBe('true');
    expect(toolOf(field, 'italic').getAttribute('aria-pressed')).toBe('false');
    expect(field.shadowRoot!.activeElement).toBe(textOf(field));

    await userEvent.click(toolOf(field, 'undo'));
    expect(field.value).toBe('<p>word</p>');
  });

  it('makes a heading by its menu', async () => {
    const field = mount('<ui-rich-text-editor value="<p>Title</p>"></ui-rich-text-editor>');

    await userEvent.click(textOf(field));
    await userEvent.click(toolOf(field, 'heading'));
    await userEvent.click(page.getByRole('menuitem', { name: 'Heading 2' }));

    expect(field.value).toBe('<h2>Title</h2>');
    expect(toolOf(field, 'heading').textContent).toBe('Heading 2');
  });

  it('is one tab stop after the text; the arrows move in it', async () => {
    const field = mount('<ui-rich-text-editor></ui-rich-text-editor>');
    const focused = () => (field.shadowRoot!.activeElement as HTMLElement).dataset['tool'];

    await userEvent.click(textOf(field));
    await userEvent.tab();
    expect(focused()).toBe('heading');
    await userEvent.keyboard('{ArrowRight}{ArrowRight}');
    expect(focused()).toBe('italic');
    await userEvent.keyboard('{Escape}');
    await vi.waitFor(() => expect(field.shadowRoot!.activeElement).toBe(textOf(field)));
    await userEvent.keyboard('{Alt>}{F10}{/Alt}');
    expect(focused()).toBe('italic');
  });

  it('has the app\'s tools, which get the editor', async () => {
    const field = mount('<ui-rich-text-editor value="<p>Hi</p>"></ui-rich-text-editor>');
    const { promise, resolve } = Promise.withResolvers<string>();

    field.toolbar = ['|', 'bold', '|', {
      id: 'name',
      label: 'Insert the name',
      icon: 'url("data:,")',
      onSelect: async (editor) => editor.commands.insertContent(await promise),
    }, {
      id: 'more',
      label: 'More',
      icon: 'url("data:,")',
      menu: (editor) => [{ label: 'Date', onSelect: () => editor.commands.insertContent('today') }],
    }, '|'];

    expect(toolIds(field)).toEqual(['bold', 'name', 'more']);
    expect(field.shadowRoot!.querySelectorAll('.separator').length).toBe(1);

    await userEvent.click(textOf(field));
    await userEvent.keyboard('{End}');
    await userEvent.click(toolOf(field, 'name'));
    resolve('Ada');
    await vi.waitFor(() => expect(textOf(field).textContent).toBe('HiAda'));

    await userEvent.click(toolOf(field, 'more'));
    await userEvent.click(page.getByRole('menuitem', { name: 'Date' }));
    expect(textOf(field).textContent).toBe('HiAdatoday');
  });

  it('has its texts from the adapter', () => {
    const field = mount('<ui-app-root><ui-rich-text-editor></ui-rich-text-editor></ui-app-root>');

    const i18n: I18nAdapter = {
      currentLocale: () => 'de',
      translate: (namespace, key) => (namespace === 'uiTiptap' && key === 'bold' ? 'Fett' : null),
    };

    document.querySelector('ui-app-root')!.i18n = i18n;
    expect(toolOf(field, 'bold').getAttribute('aria-label')).toBe('Fett');
    expect(toolOf(field, 'italic').getAttribute('aria-label')).toBe('Italic');
  });
});

describe('links', () => {
  const apply = () => userEvent.click(page.getByRole('button', { name: 'Apply' }));

  it('are made in a dialog, changed and removed', async () => {
    const field = mount('<ui-rich-text-editor value="<p>site</p>"></ui-rich-text-editor>');

    await userEvent.click(textOf(field));
    await userEvent.keyboard('{ControlOrMeta>}a{/ControlOrMeta}');
    await userEvent.click(toolOf(field, 'link'));
    await userEvent.fill(page.getByRole('textbox', { name: 'Address' }), 'example.com');
    await apply();
    await vi.waitFor(() => expect(textOf(field).querySelector('a')?.getAttribute('href')).toBe('https://example.com'));

    await vi.waitFor(() => expect(field.shadowRoot!.activeElement).toBe(textOf(field)));
    await userEvent.keyboard('{ControlOrMeta>}k{/ControlOrMeta}');
    await expect.element(page.getByRole('textbox', { name: 'Address' })).toHaveValue('https://example.com');
    await userEvent.click(page.getByRole('button', { name: 'Remove link' }));
    await vi.waitFor(() => expect(field.value).toBe('<p>site</p>'));
  });

  it('get a text where none is selected, and no script', async () => {
    const field = mount('<ui-rich-text-editor></ui-rich-text-editor>');

    await userEvent.click(textOf(field));
    await userEvent.click(toolOf(field, 'link'));
    await userEvent.fill(page.getByRole('textbox', { name: 'Address' }), 'javascript:alert(1)');
    await apply();
    await expect.element(page.getByText('Please enter a web or email address.')).toBeVisible();

    await userEvent.fill(page.getByRole('textbox', { name: 'Address' }), 'ada@example.com');
    await userEvent.fill(page.getByRole('textbox', { name: 'Text' }), 'Ada');
    await apply();
    await vi.waitFor(() => expect(textOf(field).querySelector('a')?.textContent).toBe('Ada'));
    expect(textOf(field).querySelector('a')!.getAttribute('href')).toBe('mailto:ada@example.com');

    await vi.waitFor(() => expect(field.shadowRoot!.activeElement).toBe(textOf(field)));
    await userEvent.keyboard('!');
    expect(textOf(field).querySelector('a')!.textContent).toBe('Ada');
  });

  it('are chosen the app\'s way', async () => {
    const field = mount(`<ui-rich-text-editor value='<p><a href="/a">Old</a></p>'></ui-rich-text-editor>`);
    const pickLink = vi.fn(async () => ({ href: '/b', text: 'New' }));

    field.pickLink = pickLink;
    field.editor!.commands.setTextSelection(2);
    await userEvent.click(toolOf(field, 'link'));
    await vi.waitFor(() => expect(textOf(field).querySelector('a')!.textContent).toBe('New'));
    expect(textOf(field).querySelector('a')!.getAttribute('href')).toBe('/b');
    expect(pickLink).toHaveBeenCalledWith({ href: '/a', text: 'Old' });
  });
});

describe('images', () => {
  it('have a button only where the app can give one', async () => {
    const field = mount('<ui-rich-text-editor></ui-rich-text-editor>');

    expect(toolIds(field)).not.toContain('image');
    field.pickImage = () => ({ src: image, alt: 'A cat' });
    await userEvent.click(textOf(field));
    await userEvent.click(toolOf(field, 'image'));
    await vi.waitFor(() => expect(textOf(field).querySelector('img')?.alt).toBe('A cat'));
    expect(field.value).toContain('alt="A cat"');
  });

  it('are uploaded when pasted: the form waits, the text stays editable', async () => {
    const field = mount('<ui-rich-text-editor value="<p>ab</p>"></ui-rich-text-editor>');
    const { promise, resolve } = Promise.withResolvers<{ src: string }>();

    field.uploadImage = () => promise;
    field.editor!.commands.setTextSelection(3);
    paste(field, [imageFile()]);

    expect(field.shadowRoot!.querySelector('.upload')).not.toBeNull();
    expect(field.validity.badInput).toBe(true);
    expect(field.value).toBe('<p>ab</p>');

    field.editor!.commands.insertContentAt(1, 'x');
    resolve({ src: image });
    await vi.waitFor(() => expect(field.value).toMatch(/^<p>xab<\/p><img /));
    expect(field.shadowRoot!.querySelector('.upload')).toBeNull();
    expect(field.validity.valid).toBe(true);
  });

  it('that fail go, and the user is told', async () => {
    const field = mount('<ui-rich-text-editor></ui-rich-text-editor>');
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});

    field.uploadImage = () => Promise.reject(new Error('full'));
    paste(field, [imageFile()]);
    await expect.element(page.getByText('The image could not be uploaded.')).toBeVisible();
    expect(field.shadowRoot!.querySelector('.upload')).toBeNull();
    expect(log).toHaveBeenCalledOnce();
    log.mockRestore();
    await userEvent.click(page.getByRole('button', { name: 'OK' }));
  });

  it('stop their upload when the field goes', async () => {
    const field = mount('<ui-rich-text-editor></ui-rich-text-editor>');
    let given: AbortSignal | undefined;

    field.uploadImage = (_file, signal) => {
      given = signal;

      return new Promise(() => {});
    };
    paste(field, [imageFile()]);
    field.remove();
    await vi.waitFor(() => expect(given?.aborted).toBe(true));
  });
});

describe('extensions', () => {
  const Note = Node.create({
    name: 'note',
    group: 'block',
    content: 'inline*',
    parseHTML: () => [{ tag: 'aside' }],
    renderHTML: () => ['aside', 0],
  });

  it('of the app\'s keep what they know, in the app\'s look', () => {
    const field = mount('<ui-rich-text-editor></ui-rich-text-editor>');

    field.extensions = [Note];
    field.contentStyles = 'aside { color: rgb(1, 2, 3); }';
    field.value = '<aside>Careful</aside>';

    expect(getComputedStyle(textOf(field).querySelector('aside')!).color).toBe('rgb(1, 2, 3)');

    const { editor } = field;

    // The same ones in another list: the editor stays.
    field.extensions = [Note];
    expect(field.editor).toBe(editor);
  });
});

import { describe, expect, it, vi } from 'vitest';

import type { TextFieldElement } from '../../../main/index.js';
import { createDialogsController } from '../../../main/index.js';
import { buttonLabels, click, closed, form, nativeDialog, openDialog, press, slotText } from './helpers.js';

const field = () => form()!.querySelector<TextFieldElement>('[name="value"]')!;
const input = () => field().shadowRoot!.querySelector('input')!;

// Types into the field as the user does.
function type(text: string): void {
  input().value = text;
  input().dispatchEvent(new InputEvent('input', { bubbles: true, composed: true }));
}

describe('prompt', () => {
  it('a text field with the focus and its text selected; Confirm answers with the text', async () => {
    const result = createDialogsController().prompt({ label: 'Name', value: 'report.pdf', placeholder: 'A name' });

    await openDialog();
    expect(slotText('title')).toBe('Input');
    expect(buttonLabels()).toEqual(['OK', 'Cancel']);
    expect(field().label).toBe('Name');
    expect(field().placeholder).toBe('A name');
    expect(field().getBoundingClientRect().width).toBe(form()!.getBoundingClientRect().width);
    await vi.waitFor(() => expect(field().matches(':focus-within')).toBe(true));
    expect([input().selectionStart, input().selectionEnd]).toEqual([0, 10]);

    type('summary.pdf');
    await click('OK');

    expect(await result).toEqual({ canceled: false, action: 'confirm', value: 'summary.pdf' });
    await closed();
  });

  it('Enter in the field confirms; the title and the buttons\' texts are the config\'s', async () => {
    const result = createDialogsController().prompt({ title: 'Rename file', buttons: { confirm: 'Rename' } });

    await openDialog();
    expect(slotText('title')).toBe('Rename file');
    expect(buttonLabels()).toEqual(['Rename', 'Cancel']);

    type('a.txt');
    press('Enter', input());

    expect(await result).toEqual({ canceled: false, action: 'confirm', value: 'a.txt' });
  });

  it('required: an empty field keeps the dialog open; maxLength limits the field', async () => {
    const result = createDialogsController().prompt({ required: true, maxLength: 5 });

    await openDialog();
    expect(field().maxLength).toBe(5);
    await click('OK');
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(result.pending).toBe(true);
    expect(nativeDialog()!.open).toBe(true);

    type('abc');
    await click('OK');
    expect(await result).toEqual({ canceled: false, action: 'confirm', value: 'abc' });
  });

  it('Cancel and Escape cancel; update() keeps the field', async () => {
    const dialogs = createDialogsController();
    const first = dialogs.prompt({ value: 'x' });

    await openDialog();
    type('typed');
    first.update({ title: 'Again', content: 'no' });
    await vi.waitFor(() => expect(slotText('title')).toBe('Again'));
    expect(input().value).toBe('typed');
    await click('Cancel');
    expect(await first).toEqual({ canceled: true, aborted: false });
    await closed();

    const second = dialogs.prompt({});
    await openDialog();
    press('Escape');
    expect(await second).toEqual({ canceled: true, aborted: false });
  });
});

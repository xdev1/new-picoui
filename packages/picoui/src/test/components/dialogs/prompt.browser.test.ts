import { afterEach, describe, expect, it, vi } from 'vitest';

import type { TextFieldElement } from '../../../main/index.js';
import { DialogsController } from '../../../main/index.js';
import { buttonLabels, click, closed, form, nativeDialog, noteText, openDialog, press, slotText } from './helpers.js';

const field = () => form()!.querySelector<TextFieldElement>('[name="value"]')!;
const input = () => field().shadowRoot!.querySelector('input')!;

// Types into the field as the user does.
function type(text: string): void {
  input().value = text;
  input().dispatchEvent(new InputEvent('input', { bubbles: true, composed: true }));
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('prompt', () => {
  it('a text field with the focus and its text selected; Confirm answers with the text', async () => {
    const result = new DialogsController().prompt({ label: 'Name', value: 'report.pdf', placeholder: 'A name' });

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
    const result = new DialogsController().prompt({ title: 'Rename file', buttons: { confirm: 'Rename' } });

    await openDialog();
    expect(slotText('title')).toBe('Rename file');
    expect(buttonLabels()).toEqual(['Rename', 'Cancel']);

    type('a.txt');
    press('Enter', input());

    expect(await result).toEqual({ canceled: false, action: 'confirm', value: 'a.txt' });
  });

  it('required: an empty field keeps the dialog open; maxLength limits the field', async () => {
    const result = new DialogsController().prompt({ required: true, maxLength: 5 });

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
    const dialogs = new DialogsController();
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

  it('selection: the part of the text that is selected, by two positions', async () => {
    const dialogs = new DialogsController();
    const name = dialogs.prompt({ value: 'report-2026.pdf', selection: [0, 11] });

    await openDialog();
    await vi.waitFor(() => expect(field().matches(':focus-within')).toBe(true));
    expect([input().selectionStart, input().selectionEnd]).toEqual([0, 11]);
    name.abort();
    await closed();

    const address = dialogs.prompt({ value: 'https://', selection: [8, 8] });

    await openDialog();
    expect([input().selectionStart, input().selectionEnd]).toEqual([8, 8]);
    address.abort();
    await closed();

    // An end behind the text is the text's end.
    const short = dialogs.prompt({ value: 'abc', selection: [1, 99] });

    await openDialog();
    expect([input().selectionStart, input().selectionEnd]).toEqual([1, 3]);
    short.abort();
  });

  it('selection: anything but two whole numbers from 0 on, in their order, throws', () => {
    const dialogs = new DialogsController();

    for (const selection of [[-4, 2], [3, 1], [0.5, 2], [0, Number.NaN]] as const) {
      expect(() => dialogs.prompt({ value: 'report.pdf', selection })).toThrow(RangeError);
    }
  });

  it('a prompt that throws leaves nothing behind: no spinner of a dialog that never comes', async () => {
    expect(() => new DialogsController().prompt({ selection: [2, 1] })).toThrow(RangeError);

    // Longer than a scope waits before it shows its spinner.
    await new Promise((resolve) => setTimeout(resolve, 700));
    expect(document.querySelector('[id^="internal-dialog-"]')).toBeNull();
  });

  it('process: the dialog stays open until it is done; the answer has the text and its result', async () => {
    const seen: string[] = [];
    let finish: ((id: number) => void) | undefined;
    const result = new DialogsController().prompt({
      value: 'Inbox',
      process: ({ value }) => {
        seen.push(value);

        return new Promise<number>((resolve) => (finish = resolve));
      },
    });

    await openDialog();
    type('Archive');
    await click('OK');
    await vi.waitFor(() => expect(finish).toBeDefined());
    expect(result.pending).toBe(true);

    finish!(7);

    const answer = await result;

    expect(seen).toEqual(['Archive']);
    expect(answer).toEqual({ canceled: false, action: 'confirm', value: 'Archive', result: 7 });
    if (!answer.canceled) {
      const id: number = answer.result;

      expect(id).toBe(7);
    }
  });

  it('process: a failure keeps the dialog open with the text and `errorText`; reject() with a note of its own', async () => {
    const errors = vi.spyOn(globalThis, 'reportError').mockImplementation(() => {});
    const result = new DialogsController().prompt({
      value: 'x',
      selection: [0, 0],
      process: (attempt) => {
        if (attempt.value === 'taken') attempt.reject('The name is taken.');
        if (attempt.value === 'broken') throw new Error('500');
      },
      errorText: 'The folder could not be renamed.',
    });

    await openDialog();
    type('broken');
    await click('OK');
    await vi.waitFor(() => expect(noteText()).toBe('The folder could not be renamed.'));
    expect(errors).toHaveBeenCalledOnce();
    expect(input().value).toBe('broken');
    expect(result.pending).toBe(true);

    type('taken');
    await click('OK');
    await vi.waitFor(() => expect(noteText()).toBe('The name is taken.'));
    expect(input().value).toBe('taken');

    type('free');
    await click('OK');
    expect(await result).toMatchObject({ canceled: false, value: 'free' });
  });

  it('process: accept(text) is the answer\'s text; a request to close meanwhile aborts the signal', async () => {
    const dialogs = new DialogsController();
    const trimmed = dialogs.prompt({
      value: '  Ada  ',
      process: (attempt) => attempt.accept(attempt.value.trim()),
    });

    await openDialog();
    await click('OK');
    expect(await trimmed).toMatchObject({ canceled: false, value: 'Ada' });
    await closed();

    let signal: AbortSignal | undefined;
    const stopped = dialogs.prompt({
      value: 'Ada',
      process: (attempt) => {
        signal = attempt.signal;

        return new Promise<void>((_resolve, reject) => {
          attempt.signal.addEventListener('abort', () => reject(attempt.signal.reason));
        });
      },
    });

    await openDialog();
    await click('OK');
    await vi.waitFor(() => expect(signal).toBeDefined());
    await click('Cancel');
    expect(signal!.aborted).toBe(true);
    expect(await stopped).toEqual({ canceled: true, aborted: false });
  });

  it('the types: `errorText` needs `process`; without one, no result', () => {
    const check = (dialogs: DialogsController): void => {
      // @ts-expect-error: `errorText` needs `process`
      void dialogs.prompt({ errorText: 'Not renamed.' });
      // @ts-expect-error: two positions, not one
      void dialogs.prompt({ selection: [4] });

      void dialogs.prompt({}).then((answer) => {
        if (!answer.canceled) {
          // @ts-expect-error: no `process`, no result
          const result: number = answer.result;

          void result;
        }
      });
    };

    expect(typeof check).toBe('function');
  });
});

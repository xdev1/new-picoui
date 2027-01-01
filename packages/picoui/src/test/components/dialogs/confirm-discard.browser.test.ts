import { describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';

import { h } from '../../../main/components/dialogs/dom.js';
import type { TextFieldElement } from '../../../main/index.js';
import { DialogsController } from '../../../main/index.js';
import { buttonLabels, click, closeButton, closed, form, noteText, openDialog, press, tick } from './helpers.js';

if (!customElements.get('test-discard-text-field')) {
  const { TextFieldElement: Field } = await import('../../../main/index.js');

  customElements.define('test-discard-text-field', class extends Field {});
}

const controller = () => new DialogsController();

const fields = (name = '') =>
  h('div', null, h('input', { name: 'name', value: name }), h('input', { name: 'age', value: '42' }));

const nameInput = () => form()!.querySelector<HTMLInputElement>('[name="name"]')!;

// Types at the end of a field's text, as the user does.
async function type(input: HTMLInputElement, keys: string): Promise<void> {
  await userEvent.click(input);
  await userEvent.keyboard(`{End}${keys}`);
}

// The library's discard question, in place of the dialog's buttons.
const asksDiscard = () => vi.waitFor(() => expect(buttonLabels()).toEqual(['Discard', 'Keep editing']));

describe('confirmDiscard', () => {
  it('without changes, Cancel, Escape and the close button close at once', async () => {
    const dialogs = controller();

    for (const close of [() => click('Cancel'), () => press('Escape'), () => closeButton()!.click()]) {
      const result = dialogs.form({ content: fields('Ada'), confirmDiscard: true });

      await openDialog();
      // A click into a field and a key that changes nothing are no changes.
      await userEvent.click(nameInput());
      await userEvent.keyboard('{ArrowLeft}');
      await close();

      expect(await result).toEqual({ canceled: true, aborted: false });
      await closed();
    }
  });

  it('with changes it asks first: "Keep editing" stays, "Discard" closes as canceled', async () => {
    const result = controller().form({ content: fields('Ada'), confirmDiscard: true });

    await openDialog();
    await type(nameInput(), ' Lovelace');
    await click('Cancel');
    await asksDiscard();
    expect(noteText()).toContain('Discard your changes?');
    expect(result.pending).toBe(true);

    await click('Keep editing');
    await vi.waitFor(() => expect(buttonLabels()).toEqual(['OK', 'Cancel']));
    expect(nameInput().value).toBe('Ada Lovelace');
    expect(result.pending).toBe(true);

    press('Escape');
    await asksDiscard();
    await click('Discard');
    expect(await result).toEqual({ canceled: true, aborted: false });
  });

  it('what is typed and taken back is no change', async () => {
    const result = controller().form({ content: fields('Ada'), confirmDiscard: true });

    await openDialog();
    await type(nameInput(), 'x');
    expect(nameInput().value).toBe('Adax');
    await userEvent.keyboard('{Backspace}');
    expect(nameInput().value).toBe('Ada');
    await click('Cancel');

    expect(await result).toEqual({ canceled: true, aborted: false });
  });

  it('a value the app sets before the user\'s first action is no change', async () => {
    const result = controller().form({ content: fields(), confirmDiscard: true });

    await openDialog();
    // Loaded by the app after the dialog opened.
    nameInput().value = 'Ada';
    await userEvent.click(nameInput());
    await click('Cancel');

    expect(await result).toEqual({ canceled: true, aborted: false });
  });

  it('a field of this package counts by its form value; a field without a name once it changed', async () => {
    const dialogs = controller();
    const field = document.createElement('test-discard-text-field') as TextFieldElement;

    field.name = 'title';
    field.label = 'Title';

    const named = dialogs.form({ content: field, confirmDiscard: true });

    await openDialog();
    await userEvent.type(field.shadowRoot!.querySelector('input')!, 'Dr.');
    await click('Cancel');
    await asksDiscard();
    await click('Discard');
    await named;
    await closed();

    const nameless = h('input', { value: 'x' }) as HTMLInputElement;
    const unnamed = dialogs.form({ content: h('div', null, nameless), confirmDiscard: true });

    await openDialog();
    await type(nameless, 'y');
    await userEvent.keyboard('{Backspace}');
    // Not in the form's values, so nothing tells that it was taken back.
    await click('Cancel');
    await asksDiscard();
    await click('Discard');
    expect(await unnamed).toEqual({ canceled: true, aborted: false });
  });

  it('a submit needs no question; an abort never asks', async () => {
    const dialogs = controller();
    const saved = dialogs.form({ content: fields('Ada'), confirmDiscard: true });

    await openDialog();
    await type(nameInput(), '!');
    await click('OK');
    expect(await saved).toMatchObject({ canceled: false, action: 'confirm' });
    await closed();

    const stopped = dialogs.form({ content: fields('Ada'), confirmDiscard: true });

    await openDialog();
    await type(nameInput(), '!');
    stopped.abort();
    expect(await stopped).toEqual({ canceled: true, aborted: true });
  });

  it('with `process`: asked too, also after a failed save', async () => {
    const errors = vi.spyOn(globalThis, 'reportError').mockImplementation(() => {});
    const result = controller().form({
      content: fields('Ada'),
      confirmDiscard: true,
      process: () => Promise.reject(new Error('500')),
      errorText: 'Not saved.',
    });

    await openDialog();
    await type(nameInput(), '!');
    await click('OK');
    await vi.waitFor(() => expect(noteText()).toBe('Not saved.'));

    await click('Cancel');
    await asksDiscard();
    await click('Discard');
    expect(await result).toEqual({ canceled: true, aborted: false });
    expect(errors).toHaveBeenCalledOnce();
  });

  it('in a loop without `guardClose`: the dialog asks itself, the loop gets only the submits', async () => {
    const handle = controller().formAttempts({ content: fields('Ada'), confirmDiscard: true });
    const kinds: string[] = [];

    void (async () => {
      for await (const attempt of handle) {
        kinds.push(attempt.kind);
        attempt.reject('The name is taken.');
      }
    })();

    await openDialog();
    await type(nameInput(), '!');
    await click('OK');
    await vi.waitFor(() => expect(noteText()).toBe('The name is taken.'));

    await click('Cancel');
    await asksDiscard();
    await click('Discard');
    expect(await handle).toEqual({ canceled: true, aborted: false });
    expect(kinds).toEqual(['submit']);
  });

  it('Escape, then Escape again: the second one answers Discard', async () => {
    const result = controller().form({ content: fields('Ada'), confirmDiscard: true });

    await openDialog();
    await type(nameInput(), '!');
    press('Escape');
    await asksDiscard();
    await tick();
    expect(result.pending).toBe(true);

    press('Escape');
    expect(await result).toEqual({ canceled: true, aborted: false });
  });

  it('without the option nothing is asked', async () => {
    const result = controller().form({ content: fields('Ada') });

    await openDialog();
    await type(nameInput(), '!');
    await click('Cancel');

    expect(await result).toEqual({ canceled: true, aborted: false });
  });
});

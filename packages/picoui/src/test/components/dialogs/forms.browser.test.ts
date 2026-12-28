import { describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';

import { h } from '../../../main/components/dialogs/dom.js';
import { DialogsController, FormDialogData } from '../../../main/index.js';
import { button, buttonLabels, click, closeButton, form, noteText, openDialog, press, tick } from './helpers.js';

const controller = () => new DialogsController();

const fields = (value = '', required = false) =>
  h('div', null, h('input', { name: 'name', value, required }), h('input', { name: 'age', value: '42' }));

const nameInput = () => form()!.querySelector<HTMLInputElement>('[name="name"]')!;

describe('form dialogs', () => {
  it('await: the first valid submit, with the form\'s data', async () => {
    const result = controller().form({ content: fields('Ada') });

    await openDialog();
    expect(form()).not.toBeNull();
    await click('OK');

    const answer = await result;
    expect(answer.canceled).toBe(false);
    if (!answer.canceled) {
      expect(answer.action).toBe('confirm');
      expect(answer.data.string('name')).toBe('Ada');
      expect(answer.data.number('age')).toBe(42);
    }
  });

  it('native validation keeps an invalid form open', async () => {
    const handle = controller().form({ content: fields('', true) });

    await openDialog();
    await click('OK');
    await tick();
    expect(handle.pending).toBe(true);

    nameInput().value = 'Ada';
    await click('OK');
    expect((await handle).canceled).toBe(false);
  });

  it('nativeValidation: false sets novalidate and leaves the verdict to validate', async () => {
    const validate = vi.fn(() => true);
    const handle = controller().form({ content: fields('', true), nativeValidation: false, validate });

    await openDialog();
    expect(form()!.noValidate).toBe(true);
    await click('OK');

    expect((await handle).canceled).toBe(false);
    expect(validate).toHaveBeenCalledWith(form() ?? expect.any(HTMLFormElement));
  });

  it('validate\'s false keeps it open and focuses the field marked invalid', async () => {
    let valid = false;
    const handle = controller().form({
      content: fields('x'),
      validate: (f) => {
        f.querySelector('[name="name"]')!.setAttribute('aria-invalid', String(!valid));
        return valid;
      },
    });

    await openDialog();
    await click('OK');
    await vi.waitFor(() => expect(document.activeElement).toBe(nameInput()));
    expect(handle.pending).toBe(true);

    valid = true;
    await click('OK');
    expect((await handle).canceled).toBe(false);
  });

  it('an async validate: a second click while it runs is dropped', async () => {
    let release!: (valid: boolean) => void;
    const validate = vi.fn(() => new Promise<boolean>((resolve) => (release = resolve)));
    const handle = controller().form({ content: fields('x'), validate });

    await openDialog();
    await click('OK');
    await click('OK');
    expect(validate).toHaveBeenCalledTimes(1);

    release(true);
    expect((await handle).canceled).toBe(false);
  });

  it('Cancel cancels', async () => {
    const handle = controller().form({ content: fields() });

    await openDialog();
    await click('Cancel');
    expect(await handle).toEqual({ canceled: true, aborted: false });
  });

  it('a button of its own submits with the form\'s data, without validation if it says so', async () => {
    const handle = controller().form({
      content: fields('', true),
      buttons: { draft: { text: 'Save draft', validate: false } },
    });

    await openDialog();
    await click('Save draft');
    const answer = await handle;
    expect(answer).toMatchObject({ canceled: false, action: 'draft' });
  });
});

describe('iterated forms', () => {
  it('reject() without a note keeps the dialog open and shows nothing', async () => {
    const handle = controller().form({ content: fields('x') });
    await openDialog();

    let attempts = 0;
    const loop = (async () => {
      for await (const attempt of handle) {
        attempts += 1;
        if (attempts === 1) {
          attempt.reject();
        } else {
          attempt.accept();
        }
      }
    })();

    await click('OK');
    await vi.waitFor(() => expect(attempts).toBe(1));
    expect(noteText()).toBe('');
    expect(handle.pending).toBe(true);

    await click('OK');
    expect((await handle).canceled).toBe(false);
    await loop;
  });

  it('reject() keeps the dialog open with a note; accept() closes it', async () => {
    const handle = controller().form({ content: fields('taken') });
    await openDialog();

    const loop = (async () => {
      for await (const attempt of handle) {
        if (attempt.data.string('name') === 'taken') {
          attempt.reject({ message: 'The name is taken.', title: 'Not saved' });
        } else {
          attempt.accept();
        }
      }
    })();

    await click('OK');
    await vi.waitFor(() => expect(noteText()).toBe('The name is taken.'));
    expect(handle.pending).toBe(true);

    nameInput().value = 'free';
    await click('OK');
    const answer = await handle;
    await loop;

    expect(answer.canceled).toBe(false);
    if (!answer.canceled) {
      expect(answer.data.string('name')).toBe('free');
    }
  });

  it('after a slow submit the focus goes back to the button, but not away from a field the app focused', async () => {
    const handle = controller().form({ content: fields('Ada') });
    const focusButton = () => button('OK').focus();
    const hasButtonFocus = () => button('OK').matches(':focus-within');
    // Longer than the button's delay, so its spinner shows and the content is inert.
    const save = () => new Promise((resolve) => setTimeout(resolve, 300));
    const frames = async () => {
      await tick();
      await new Promise((resolve) => setTimeout(resolve, 100));
    };

    let refusals = 0;

    void (async () => {
      for await (const attempt of handle) {
        await save();
        attempt.reject();
        refusals++;

        if (refusals === 2) {
          requestAnimationFrame(() => nameInput().focus());
        }
      }
    })();

    await openDialog();
    focusButton();
    await click('OK');
    await vi.waitFor(() => expect(refusals).toBe(1));
    await frames();
    expect(hasButtonFocus()).toBe(true);

    await click('OK');
    await vi.waitFor(() => expect(refusals).toBe(2));
    await frames();
    expect(document.activeElement).toBe(nameInput());

    // From the field (Enter) the content's inertness takes the focus: it is given back.
    await click('OK');
    await vi.waitFor(() => expect(refusals).toBe(3));
    await frames();
    expect(document.activeElement).toBe(nameInput());

    handle.abort();
    await handle;
  });

  it('accept(data) replaces the result\'s data', async () => {
    const handle = controller().form({ content: fields('a') });
    await openDialog();

    void (async () => {
      for await (const attempt of handle) {
        const replacement = new FormDialogData();
        replacement.set('id', '7');
        attempt.accept(replacement);
      }
    })();

    await click('OK');
    const answer = await handle;
    expect(answer.canceled).toBe(false);
    if (!answer.canceled) {
      expect([...answer.data.keys()]).toEqual(['id']);
    }
  });

  it('the loop ends when the dialog is canceled', async () => {
    const handle = controller().form({ content: fields() });
    await openDialog();

    const seen: string[] = [];
    const loop = (async () => {
      for await (const attempt of handle) {
        seen.push(attempt.kind);
      }
    })();

    await click('Cancel');
    await loop;
    expect(seen).toEqual([]);
    expect(await handle).toEqual({ canceled: true, aborted: false });
  });

  it('guardClose: Cancel, Escape and the close button come to the loop', async () => {
    const handle = controller().form({ content: fields(), guardClose: true });
    await openDialog();

    const kinds: string[] = [];
    let closes = 0;
    void (async () => {
      for await (const attempt of handle) {
        kinds.push(attempt.kind);
        if (attempt.kind === 'close') {
          closes += 1;
          if (closes < 3) {
            attempt.reject();
          } else {
            attempt.accept();
          }
        }
      }
    })();

    await click('Cancel');
    await vi.waitFor(() => expect(closes).toBe(1));
    press('Escape');
    await vi.waitFor(() => expect(closes).toBe(2));
    expect(handle.pending).toBe(true);
    closeButton()!.click();

    expect(await handle).toEqual({ canceled: true, aborted: false });
    expect(kinds).toEqual(['close', 'close', 'close']);
  });

  it('ask(): a question in place of the form, answered by its buttons', async () => {
    const handle = controller().form({ content: fields('x') });
    await openDialog();
    const answers: unknown[] = [];

    void (async () => {
      for await (const attempt of handle) {
        if (attempt.kind === 'submit') {
          const result = await attempt.ask({
            content: 'Overwrite?',
            buttons: { confirm: 'Overwrite', cancel: 'Back' },
          });
          answers.push(result);
          if (!result.canceled) {
            attempt.accept();
          } else {
            attempt.reject('Not overwritten.');
          }
        }
      }
    })();

    await click('OK');
    await vi.waitFor(() => expect(buttonLabels()).toEqual(['Overwrite', 'Back']));
    expect(noteText()).toBe('Overwrite?');
    await click('Back');
    await vi.waitFor(() => expect(buttonLabels()).toEqual(['OK', 'Cancel']));

    await click('OK');
    await vi.waitFor(() => expect(buttonLabels()).toEqual(['Overwrite', 'Back']));
    await click('Overwrite');

    expect((await handle).canceled).toBe(false);
    expect(answers).toEqual([
      { canceled: true, aborted: false },
      { canceled: false, action: 'confirm', data: undefined },
    ]);
  });

  it('ask() with a button of its own resolves its key; Escape cancels', async () => {
    const handle = controller().form({ content: fields('x') });
    await openDialog();
    const answers: string[] = [];

    void (async () => {
      for await (const attempt of handle) {
        if (attempt.kind === 'submit') {
          const result = await attempt.ask({
            content: 'Unsaved changes',
            buttons: { confirm: 'Save', cancel: 'Keep editing', discard: { text: 'Discard', danger: true } },
          });
          answers.push(result.canceled ? 'canceled' : result.action);
          if (!result.canceled && result.action === 'confirm') {
            attempt.accept();
          } else {
            attempt.reject('…');
          }
        }
      }
    })();

    await click('OK');
    await vi.waitFor(() => expect(buttonLabels()).toEqual(['Save', 'Discard', 'Keep editing']));
    press('Escape');
    await vi.waitFor(() => expect(answers).toEqual(['canceled']));
    expect(handle.pending).toBe(true);

    await click('OK');
    await click('Discard');
    await vi.waitFor(() => expect(answers).toEqual(['canceled', 'discard']));

    await click('OK');
    await click('Save');
    await handle;
    expect(answers).toEqual(['canceled', 'discard', 'confirm']);
  });

  it('askDiscard(): Escape answers Discard', async () => {
    const handle = controller().form({ content: fields(), guardClose: true });
    await openDialog();

    void (async () => {
      for await (const attempt of handle) {
        if (attempt.kind !== 'close') {
          continue;
        }
        if (await attempt.askDiscard()) {
          attempt.accept();
        } else {
          attempt.reject();
        }
      }
    })();

    press('Escape');
    await vi.waitFor(() => expect(buttonLabels()).toEqual(['Discard', 'Keep editing']));
    press('Escape');
    expect(await handle).toEqual({ canceled: true, aborted: false });
  });

  it('a pending question is aborted when the dialog is aborted', async () => {
    const handle = controller().form({ content: fields('x') });
    await openDialog();
    let answer: unknown;

    void (async () => {
      for await (const attempt of handle) {
        if (attempt.kind === 'submit') {
          answer = await attempt.ask({ content: 'Sure?' });
        }
      }
    })();

    await click('OK');
    await vi.waitFor(() => expect(noteText()).toBe('Sure?'));
    handle.abort();

    expect(await handle).toEqual({ canceled: true, aborted: true });
    await vi.waitFor(() => expect(answer).toEqual({ canceled: true, aborted: true }));
  });
});

describe('disableInvalidConfirm', () => {
  const typeName = (value: string): void => {
    nameInput().value = value;
    nameInput().dispatchEvent(new Event('input', { bubbles: true }));
  };
  const looksDisabled = (label: string): boolean => button(label).getAttribute('aria-disabled') === 'true';

  it('Confirm looks disabled while the browser\'s constraints fail, a click still validates', async () => {
    const result = controller().form({ content: fields('', true), disableInvalidConfirm: true });

    await openDialog();
    await vi.waitFor(() => expect(looksDisabled('OK')).toBe(true));
    expect(button('OK').disabled).toBe(false);
    expect(looksDisabled('Cancel')).toBe(false);

    await click('OK');
    await tick();
    expect(result.pending).toBe(true);

    typeName('Ada');
    await vi.waitFor(() => expect(looksDisabled('OK')).toBe(false));
    typeName('');
    await vi.waitFor(() => expect(looksDisabled('OK')).toBe(true));
    typeName('Ada');
    await click('OK');
    expect((await result).canceled).toBe(false);
  });

  it('off by default', async () => {
    const plain = controller().form({ content: fields('', true) });
    await openDialog();
    await tick();
    expect(looksDisabled('OK')).toBe(false);
    plain.abort();
    await plain;
  });

  it('nativeValidation off: the browser\'s constraints do not count', async () => {
    const result = controller().form({
      content: fields('', true),
      disableInvalidConfirm: true,
      nativeValidation: false,
    });

    await openDialog();
    await tick();
    expect(looksDisabled('OK')).toBe(false);
    result.abort();
    await result;
  });

  it('a phone: the dialog is never wider than the window', async () => {
    await page.viewport(390, 800);

    const result = controller().form({ content: fields('Ada') });
    const box = (await openDialog()).getBoundingClientRect();

    expect(box.left).toBeGreaterThanOrEqual(0);
    expect(box.right).toBeLessThanOrEqual(390);

    result.abort();
    await result;
    await page.viewport(1200, 800);
  });
});

import { afterEach, describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';

import { h } from '../../../main/components/dialogs/dom.js';
import type { FormAttempt } from '../../../main/index.js';
import { DialogsController, FormDialogData } from '../../../main/index.js';
import {
  button,
  buttonLabels,
  click,
  closeButton,
  closed,
  form,
  noteText,
  openDialog,
  press,
  tick,
} from './helpers.js';

const controller = () => new DialogsController();

const fields = (value = '', required = false) =>
  h('div', null, h('input', { name: 'name', value, required }), h('input', { name: 'age', value: '42' }));

const nameInput = () => form()!.querySelector<HTMLInputElement>('[name="name"]')!;

// What `reportError()` gets, kept from the page: there it would fail the test as an error nobody caught.
const reportedErrors = () => vi.spyOn(globalThis, 'reportError').mockImplementation(() => {});

// A dialog of attempts whose loop answers nothing: the test does, with the attempt it got last.
async function openAttempts(config: { guardClose?: boolean; createAnother?: boolean } = {}) {
  const handle = controller().formAttempts({ content: fields('Ada'), ...config });
  const seen: { kinds: string[]; submit?: FormAttempt } = { kinds: [] };

  void (async () => {
    for await (const attempt of handle) {
      seen.kinds.push(attempt.kind);

      if (attempt.kind === 'submit') {
        seen.submit = attempt;
      } else {
        attempt.accept();
      }
    }
  })();

  await openDialog();

  // A submit, which the loop has then.
  const submit = async (): Promise<FormAttempt> => {
    delete seen.submit;
    await click('OK');
    await vi.waitFor(() => expect(seen.submit).toBeDefined());

    return seen.submit!;
  };

  return { handle, seen, submit };
}

afterEach(() => {
  vi.restoreAllMocks();
});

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

describe('process', () => {
  it('saves before the dialog closes; the answer has the form\'s data', async () => {
    const saved: string[] = [];
    const result = controller().form({
      content: fields('Ada'),
      process: async ({ action, data }) => {
        saved.push(`${action}: ${data.string('name')}`);
      },
    });

    await openDialog();
    await click('OK');

    const answer = await result;

    expect(saved).toEqual(['confirm: Ada']);
    expect(answer).toMatchObject({ canceled: false, action: 'confirm' });
    if (!answer.canceled) {
      expect(answer.data.string('name')).toBe('Ada');
    }
  });

  it('the answer has what it returned as its `result`; without `process` none', async () => {
    const dialogs = controller();
    const created = dialogs.form({
      content: fields('Ada'),
      process: async ({ data }) => ({ id: 7, name: data.string('name') }),
    });

    await openDialog();
    await click('OK');

    const answer = await created;

    expect(answer).toMatchObject({ canceled: false, action: 'confirm', result: { id: 7, name: 'Ada' } });
    if (!answer.canceled) {
      const id: number = answer.result.id;

      expect(id).toBe(7);
    }

    await closed();

    const plain = dialogs.form({ content: fields('Ada') });

    await openDialog();
    await click('OK');

    const plainAnswer = await plain;

    expect(plainAnswer.canceled).toBe(false);
    if (!plainAnswer.canceled) {
      const none: undefined = plainAnswer.result;

      expect(none).toBeUndefined();
      expect('result' in plainAnswer).toBe(true);
    }
  });

  it('the result is that of the submit that closed the dialog, not of a refused one', async () => {
    let calls = 0;
    const result = controller().form({
      content: fields('Ada'),
      process: (attempt) => {
        calls++;

        if (calls === 1) attempt.reject('The name is taken.');

        return calls;
      },
    });

    await openDialog();
    await click('OK');
    await vi.waitFor(() => expect(noteText()).toBe('The name is taken.'));
    expect(result.pending).toBe(true);

    await click('OK');
    expect(await result).toMatchObject({ canceled: false, result: 2 });
  });

  it('accept(data) gives other data, and the dialog still closes only when it is done', async () => {
    let finish: ((id: string) => void) | undefined;
    const result = controller().form({
      content: fields('Ada'),
      process: (attempt) => {
        const replacement = new FormDialogData();

        replacement.set('name', 'ADA');
        attempt.accept(replacement);

        return new Promise<string>((resolve) => (finish = resolve));
      },
    });

    await openDialog();
    await click('OK');
    await vi.waitFor(() => expect(finish).toBeDefined());
    await tick();
    expect(result.pending).toBe(true);

    finish!('id-7');

    const answer = await result;

    expect(answer).toMatchObject({ canceled: false, result: 'id-7' });
    if (!answer.canceled) {
      expect(answer.data.string('name')).toBe('ADA');
    }
  });

  it('an error thrown after a reject() is reported, and changes nothing', async () => {
    const errors = reportedErrors();
    const failure = new Error('later');
    const result = controller().form({
      content: fields('Ada'),
      process: (attempt) => {
        attempt.reject('The name is taken.');
        throw failure;
      },
      errorText: 'Not saved.',
    });

    await openDialog();
    await click('OK');
    await vi.waitFor(() => expect(errors).toHaveBeenCalledExactlyOnceWith(failure));
    expect(noteText()).toBe('The name is taken.');

    result.abort();
    await result;
  });

  it('a failed save keeps the dialog open with `errorText`, and is reported', async () => {
    const errors = reportedErrors();
    const failure = new Error('500');
    let fails = true;
    const result = controller().form({
      content: fields('Ada'),
      process: async () => {
        if (fails) throw failure;
      },
      errorText: 'The person could not be saved.',
    });

    await openDialog();
    await click('OK');
    await vi.waitFor(() => expect(noteText()).toBe('The person could not be saved.'));
    expect(result.pending).toBe(true);
    expect(nameInput().value).toBe('Ada');
    expect(errors).toHaveBeenCalledExactlyOnceWith(failure);

    fails = false;
    await click('OK');
    expect((await result).canceled).toBe(false);
  });

  it('`errorText` as a function makes the note from the error, which is not reported then', async () => {
    const errors = reportedErrors();
    const result = controller().form({
      content: fields('Ada'),
      // Not async: an error thrown at once counts the same.
      process: () => {
        throw new Error('The name is taken.');
      },
      errorText: (error) => `Not saved: ${(error as Error).message}`,
    });

    await openDialog();
    await click('OK');
    await vi.waitFor(() => expect(noteText()).toBe('Not saved: The name is taken.'));
    expect(errors).not.toHaveBeenCalled();

    result.abort();
    await result;
  });

  it('without `errorText`: the library\'s own text, and the error is reported', async () => {
    const errors = reportedErrors();
    const result = controller().form({
      content: fields('Ada'),
      process: () => Promise.reject(new Error('500')),
    });

    await openDialog();
    await click('OK');
    await vi.waitFor(() => expect(noteText()).toBe('That did not work. Please try again.'));
    expect(errors).toHaveBeenCalledOnce();

    result.abort();
    await result;
  });

  it('it may answer the attempt itself: reject() with a note, accept() with other data', async () => {
    const errors = reportedErrors();
    const result = controller().form({
      content: fields('taken'),
      process: (attempt) => {
        if (attempt.data.string('name') === 'taken') {
          attempt.reject('The name is taken.');
          return;
        }

        const replacement = new FormDialogData();

        replacement.set('id', '7');
        attempt.accept(replacement);
      },
    });

    await openDialog();
    await click('OK');
    await vi.waitFor(() => expect(noteText()).toBe('The name is taken.'));
    expect(result.pending).toBe(true);

    nameInput().value = 'free';
    await click('OK');

    const answer = await result;

    expect(errors).not.toHaveBeenCalled();
    expect(answer.canceled).toBe(false);
    if (!answer.canceled) {
      expect([...answer.data.keys()]).toEqual(['id']);
    }
  });

  it('a request to close while it saves aborts the signal; the save\'s error then is neither shown nor reported', async () => {
    const errors = reportedErrors();
    let signal: AbortSignal | undefined;
    const result = controller().form({
      content: fields('Ada'),
      process: (attempt) => {
        signal = attempt.signal;

        return new Promise<void>((_resolve, reject) => {
          attempt.signal.addEventListener('abort', () => reject(attempt.signal.reason));
        });
      },
      errorText: 'Not saved.',
    });

    await openDialog();
    await click('OK');
    await vi.waitFor(() => expect(signal).toBeDefined());
    expect(signal!.aborted).toBe(false);

    await click('Cancel');
    expect(signal!.aborted).toBe(true);
    expect(await result).toEqual({ canceled: true, aborted: false });
    expect(noteText()).toBe('');
    expect(errors).not.toHaveBeenCalled();
  });

  it('a save that works after a request to close: the dialog closes as confirmed', async () => {
    let finish: (() => void) | undefined;
    const result = controller().form({
      content: fields('Ada'),
      process: () => new Promise<void>((resolve) => (finish = resolve)),
    });

    await openDialog();
    await click('OK');
    await vi.waitFor(() => expect(finish).toBeDefined());

    press('Escape');
    await tick();
    expect(result.pending).toBe(true);

    finish!();
    expect(await result).toMatchObject({ canceled: false, action: 'confirm' });
  });

  it('the types: what each of the two methods has', () => {
    const check = (dialogs: DialogsController): void => {
      const content = fields();
      const awaited = dialogs.form({ content });

      // @ts-expect-error: a form that is awaited has nothing to loop over
      void awaited[Symbol.asyncIterator];
      // @ts-expect-error: `guardClose` needs the loop
      void dialogs.form({ content, guardClose: true });
      // @ts-expect-error: `createAnother` needs `process`
      void dialogs.form({ content, createAnother: true });
      // @ts-expect-error: `errorText` needs `process`
      void dialogs.form({ content, errorText: 'Not saved.' });
      // @ts-expect-error: a loop answers the submits itself
      void dialogs.formAttempts({ content, process: () => {} });

      void dialogs.form({
        content,
        buttons: { draft: 'Save draft' },
        createAnother: true,
        errorText: 'Not saved.',
        process: (attempt) => {
          const action: 'confirm' | 'draft' = attempt.action;

          void action;
        },
      });

      void dialogs.form({ content, process: () => 7 }).then((answer) => {
        if (!answer.canceled) {
          const result: number = answer.result;
          // @ts-expect-error: the result is what `process` returns
          const text: string = answer.result;

          void [result, text];
        }
      });

      void dialogs.form({ content }).then((answer) => {
        if (!answer.canceled) {
          // @ts-expect-error: no `process`, no result
          const result: number = answer.result;

          void result;
        }
      });

      void dialogs.formAttempts({ content, confirmDiscard: true });
      // @ts-expect-error: with `guardClose` the loop decides about closing
      void dialogs.formAttempts({ content, guardClose: true, confirmDiscard: true });
    };

    expect(typeof check).toBe('function');
  });
});

describe('form attempts', () => {
  it('reject() without a note keeps the dialog open and shows nothing', async () => {
    const handle = controller().formAttempts({ content: fields('x') });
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
    const handle = controller().formAttempts({ content: fields('taken') });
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
    const handle = controller().formAttempts({ content: fields('Ada') });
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
    const handle = controller().formAttempts({ content: fields('a') });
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
    const handle = controller().formAttempts({ content: fields() });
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
    const handle = controller().formAttempts({ content: fields(), guardClose: true });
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
    const handle = controller().formAttempts({ content: fields('x') });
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
    const handle = controller().formAttempts({ content: fields('x') });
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
    const handle = controller().formAttempts({ content: fields(), guardClose: true });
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

  it('a request to close while a submit is open aborts its signal and waits: accept() closes as confirmed', async () => {
    const { handle, submit } = await openAttempts();
    const attempt = await submit();

    expect(attempt.signal.aborted).toBe(false);

    // Asked three times, taken once: Cancel spins meanwhile.
    await click('Cancel');
    press('Escape');
    closeButton()!.click();
    expect(attempt.signal.aborted).toBe(true);
    await vi.waitFor(() => expect(button('Cancel').hasAttribute('data-loading')).toBe(true));
    expect(handle.pending).toBe(true);

    attempt.accept();
    expect(await handle).toMatchObject({ canceled: false, action: 'confirm' });
    expect(button('Cancel').hasAttribute('data-loading')).toBe(false);
  });

  it('a request to close while a submit is open: reject() lets the close go on, without the note', async () => {
    const { handle, submit } = await openAttempts();
    const attempt = await submit();

    await click('Cancel');
    await tick();
    expect(handle.pending).toBe(true);

    attempt.reject('The name is taken.');
    expect(await handle).toEqual({ canceled: true, aborted: false });
    expect(noteText()).toBe('');
  });

  it('guardClose: a request to close while a submit is open comes to the loop after a reject()', async () => {
    const { handle, seen, submit } = await openAttempts({ guardClose: true });
    const attempt = await submit();

    press('Escape');
    await tick();
    expect(seen.kinds).toEqual(['submit']);

    attempt.reject();
    expect(await handle).toEqual({ canceled: true, aborted: false });
    expect(seen.kinds).toEqual(['submit', 'close']);
  });

  it('the first answer of an attempt counts', async () => {
    const { handle, submit } = await openAttempts();
    const attempt = await submit();

    attempt.reject('The name is taken.');
    attempt.accept();
    await vi.waitFor(() => expect(noteText()).toBe('The name is taken.'));
    expect(handle.pending).toBe(true);

    (await submit()).accept();
    expect((await handle).canceled).toBe(false);
  });

  it('a loop that is left while the dialog is open aborts the dialog', async () => {
    const handle = controller().formAttempts({ content: fields('Ada') });
    await openDialog();

    const loop = (async () => {
      for await (const attempt of handle) {
        void attempt;
        break;
      }
    })();

    await click('OK');
    await loop;
    expect(await handle).toEqual({ canceled: true, aborted: true });
  });

  it('an aborted dialog aborts the signal of its open submit', async () => {
    const { handle, submit } = await openAttempts();
    const attempt = await submit();

    handle.abort();
    expect(await handle).toEqual({ canceled: true, aborted: true });
    expect(attempt.signal.aborted).toBe(true);
  });

  it('a pending question is aborted when the dialog is aborted', async () => {
    const handle = controller().formAttempts({ content: fields('x') });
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

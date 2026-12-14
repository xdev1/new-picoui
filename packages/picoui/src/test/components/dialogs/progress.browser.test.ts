import { describe, expect, it, vi } from 'vitest';

import { createDialogsController } from '../../../main/index.js';
import {
  buttonLabels,
  buttons,
  click,
  closeButton,
  closed,
  dialogHost,
  nativeDialog,
  press,
  showing,
  slotText,
  tick,
} from './helpers.js';

const controller = () => createDialogsController();

function bar(): HTMLElement {
  return dialogHost()!.shadowRoot.querySelector<HTMLElement>('.progress')!;
}

function part(): HTMLElement {
  return dialogHost()!.shadowRoot.querySelector<HTMLElement>('.progress-part')!;
}

function status(): HTMLElement {
  return dialogHost()!.shadowRoot.querySelector<HTMLElement>('.progress-status')!;
}

// Waits until a progress dialog is open (it may have no buttons).
async function openProgress(): Promise<void> {
  await vi.waitFor(() => {
    expect(nativeDialog()?.open).toBe(true);
    expect(part().hidden).toBe(false);
  });
}

describe('progress dialogs', () => {
  it('a bar with the value, no buttons, no close button, Escape does nothing', async () => {
    const progress = controller().progress({ title: 'Deleting files', value: 0.25 });

    await openProgress();
    expect(bar().getAttribute('role')).toBe('progressbar');
    expect(bar().getAttribute('aria-valuenow')).toBe('25');
    expect(bar().hasAttribute('data-indeterminate')).toBe(false);
    expect(buttons()).toEqual([]);
    expect(closeButton()!.hidden).toBe(true);

    press('Escape');
    await tick();
    expect(progress.signal.aborted).toBe(false);
    expect(nativeDialog()!.open).toBe(true);

    progress.update({ value: 0.5, content: '2 of 4' });
    await vi.waitFor(() => expect(bar().getAttribute('aria-valuenow')).toBe('50'));
    expect(slotText('content')).toBe('2 of 4');

    progress.update({ value: 7 });
    await vi.waitFor(() => expect(bar().getAttribute('aria-valuenow')).toBe('100'));

    progress.dispose();
    await closed();
  });

  it('status: a line below the bar, also its spoken value', async () => {
    const progress = controller().progress({ value: 0 });

    await openProgress();
    expect(status().hidden).toBe(true);
    expect(bar().hasAttribute('aria-valuetext')).toBe(false);

    progress.update({ value: 0.15, status: 'Deleting report.pdf' });
    await vi.waitFor(() => expect(status().textContent).toBe('Deleting report.pdf'));
    expect(status().hidden).toBe(false);
    expect(bar().getAttribute('aria-valuetext')).toBe('Deleting report.pdf');

    progress.update({ status: undefined });
    await vi.waitFor(() => expect(status().hidden).toBe(true));
    expect(bar().hasAttribute('aria-valuetext')).toBe(false);

    progress.dispose();
    await closed();
  });

  it('indeterminate without a value, and again with `value: undefined`', async () => {
    const progress = controller().progress({});

    await openProgress();
    expect(bar().hasAttribute('data-indeterminate')).toBe(true);
    expect(bar().hasAttribute('aria-valuenow')).toBe(false);
    expect(slotText('title')).toBe('Please wait');

    progress.update({ value: 0.3 });
    await vi.waitFor(() => expect(bar().hasAttribute('data-indeterminate')).toBe(false));
    progress.update({ value: undefined });
    await vi.waitFor(() => expect(bar().hasAttribute('data-indeterminate')).toBe(true));

    progress.dispose();
    await closed();
  });

  it('cancelable: Cancel aborts the signal, the dialog stays until disposed', async () => {
    const progress = controller().progress({ cancelable: true, buttons: { cancel: 'Stop' } });

    await openProgress();
    expect(buttonLabels()).toEqual(['Stop']);
    expect(closeButton()!.hidden).toBe(false);

    await click('Stop');
    expect(progress.signal.aborted).toBe(true);
    await tick();
    expect(nativeDialog()!.open).toBe(true);

    progress.dispose();
    await closed();
  });

  it('cancelable: Escape cancels too', async () => {
    const progress = controller().progress({ cancelable: true });

    await openProgress();
    press('Escape');
    await vi.waitFor(() => expect(progress.signal.aborted).toBe(true));

    progress.dispose();
    await closed();
  });

  it('`using`: closed at the end of the block, also on an error', async () => {
    const dialogs = controller();

    const run = async (): Promise<void> => {
      using progress = dialogs.progress({ value: 0 });
      await openProgress();
      progress.update({ value: 0.5 });
      throw new Error('Failed');
    };

    await expect(run()).rejects.toThrow('Failed');
    await closed();
  });

  it('an abort closes it at once and aborts the signal', async () => {
    const abort = new AbortController();
    const progress = controller().progress({ abortSignal: abort.signal });

    await openProgress();
    abort.abort();
    expect(progress.signal.aborted).toBe(true);
    await closed();
    progress.dispose();
  });

  it('in a scope: the next dialog replaces it, its updates do nothing then', async () => {
    using scope = controller().scope();
    const progress = scope.progress({ content: 'Working' });

    await openProgress();
    const done = scope.success({ content: 'Done' });
    await showing('Done');

    progress.update({ content: 'Still working' });
    progress.dispose();
    await tick();
    expect(slotText('content')).toBe('Done');
    expect(part().hidden).toBe(true);

    await click('OK');
    await done;
  });
});

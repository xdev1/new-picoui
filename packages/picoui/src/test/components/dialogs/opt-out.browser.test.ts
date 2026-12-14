import { describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';

import type { DialogOptOutStore } from '../../../main/index.js';
import { createDialogsController } from '../../../main/index.js';
import {
  buttonLabels,
  click,
  clickFooterCheckbox,
  closed,
  dialogHost,
  footerCheckbox,
  openDialog,
  tick,
} from './helpers.js';

// A store in memory; `delay` makes its `get` a promise.
function memoryStore(delay?: number): DialogOptOutStore & { kept: Map<string, string> } {
  const kept = new Map<string, string>();
  return {
    kept,
    get: (key) =>
      delay === undefined
        ? kept.get(key)
        : new Promise((resolve) => setTimeout(() => resolve(kept.get(key)), delay)),
    set: (key, action) => void kept.set(key, action),
    remove: (key) => void kept.delete(key),
  };
}

// The opt-out's place in the footer, with the default checkbox in it.
function optOut(): HTMLElement {
  return dialogHost()!.shadowRoot.querySelector<HTMLElement>('.check-box')!;
}

function checkOptOut(): void {
  clickFooterCheckbox();
}

describe('opt-out (Don\'t ask again)', () => {
  it('a link button follows the checkbox, before the other buttons', async () => {
    const dialogs = createDialogsController({ optOutStore: memoryStore() });
    const result = dialogs.decide({
      content: 'Save?',
      optOutKey: 'link',
      width: 'wide',
      buttons: { later: { text: 'Ask later', variant: 'link' } },
    });

    await openDialog();
    const link = dialogHost()!.shadowRoot.querySelector<HTMLElement>('.action-button[variant="link"]')!
      .getBoundingClientRect();
    const others = [...dialogHost()!.shadowRoot.querySelectorAll<HTMLElement>('.action-button:not([variant="link"])')];

    // On one line where the dialog is wide enough (else the checkbox is above the buttons): then right after it.
    await page.viewport(900, 700);
    await tick();
    const checkBox = optOut().getBoundingClientRect();
    const beside = dialogHost()!.shadowRoot.querySelector<HTMLElement>('.action-button[variant="link"]')!
      .getBoundingClientRect();

    expect(beside.top).toBeLessThan(checkBox.bottom);
    expect(beside.left).toBeGreaterThanOrEqual(checkBox.right);
    expect(beside.left - checkBox.right).toBeLessThan(40);
    expect(Math.min(...others.map((el) => el.getBoundingClientRect().left))).toBeGreaterThan(link.right);
    await click('Ask later');
    await result;
  });

  it('checked, the answer is kept, and the next call resolves with it without a dialog', async () => {
    const store = memoryStore();
    const dialogs = createDialogsController({ optOutStore: store });

    const first = dialogs.confirm({ content: 'Move to the trash?', optOutKey: 'trash' });
    await openDialog();
    expect(optOut().hidden).toBe(false);
    expect(footerCheckbox().label).toBe('Don\'t ask again');
    checkOptOut();
    await click('OK');
    expect(await first).toEqual({ canceled: false, action: 'confirm', data: undefined });
    expect(store.kept.get('trash')).toBe('confirm');
    await closed();

    const second = dialogs.confirm({ content: 'Move to the trash?', optOutKey: 'trash' });
    expect(await second).toEqual({ canceled: false, action: 'confirm', data: undefined });
    await tick();
    expect(dialogHost()).toBeNull();
  });

  it('decide keeps the answer given: No', async () => {
    const store = memoryStore();
    const dialogs = createDialogsController({ optOutStore: store });

    const result = dialogs.decide({ content: 'Save?', optOutKey: 'save' });
    await openDialog();
    checkOptOut();
    await click('No');
    expect(await result).toMatchObject({ canceled: false, action: 'decline' });
    expect(store.kept.get('save')).toBe('decline');
  });

  it('nothing is kept unchecked, nor on Cancel', async () => {
    const store = memoryStore();
    const dialogs = createDialogsController({ optOutStore: store });

    const unchecked = dialogs.confirm({ content: 'x', optOutKey: 'a' });
    await openDialog();
    await click('OK');
    await unchecked;
    await closed();

    const canceled = dialogs.confirm({ content: 'x', optOutKey: 'a' });
    await openDialog();
    checkOptOut();
    await click('Cancel');
    expect(await canceled).toMatchObject({ canceled: true });
    expect(store.kept.size).toBe(0);
  });

  it('a message says Don\'t show again; without a key there is no checkbox', async () => {
    const dialogs = createDialogsController({ optOutStore: memoryStore() });

    const tip = dialogs.info({ content: 'Tip', optOutKey: 'tip' });
    await openDialog();
    expect(footerCheckbox().label).toBe('Don\'t show again');
    await click('OK');
    await tip;
    await closed();

    const plain = dialogs.info({ content: 'x' });
    await openDialog();
    expect(optOut().hidden).toBe(true);
    await click('OK');
    await plain;
  });

  it('a critical dialog has none', async () => {
    const dialogs = createDialogsController({ optOutStore: memoryStore() });

    const result = dialogs.confirm({ critical: true, content: 'Delete?', optOutKey: 'delete' });
    await openDialog();
    expect(optOut().hidden).toBe(true);
    await click('Cancel');
    await result;
  });

  it('an async store: asks when it has nothing, or an answer the dialog no longer has', async () => {
    const store = memoryStore(20);
    store.kept.set('k', 'gone');
    const dialogs = createDialogsController({ optOutStore: store });

    const result = dialogs.confirm({ content: 'x', optOutKey: 'k' });
    result.update({ content: 'patched while the store answers' });
    await openDialog();
    expect(buttonLabels()).toEqual(['OK', 'Cancel']);
    expect(dialogHost()!.querySelector('[slot="content"]')!.textContent).toBe('patched while the store answers');
    await click('OK');
    await result;
  });

  it('an abort while the store answers settles it as aborted', async () => {
    const dialogs = createDialogsController({ optOutStore: memoryStore(50) });

    const result = dialogs.confirm({ content: 'x', optOutKey: 'k' });
    result.abort();
    expect(await result).toEqual({ canceled: true, aborted: true });
  });

  it('optIn() forgets the answer; without a store the key throws', async () => {
    const store = memoryStore();
    store.kept.set('trash', 'confirm');
    const dialogs = createDialogsController({ optOutStore: store });

    await dialogs.optIn('trash');
    expect(store.kept.has('trash')).toBe(false);

    const without = createDialogsController();
    expect(() => without.confirm({ content: 'x', optOutKey: 'k' })).toThrow(TypeError);
    await expect(without.optIn('k')).rejects.toThrow(TypeError);
    await vi.waitFor(() => expect(document.querySelector('[id^="internal-dialog-"]')).toBeNull());
  });
});

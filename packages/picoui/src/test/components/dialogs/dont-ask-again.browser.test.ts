import { describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';

import { DialogsController } from '../../../main/index.js';
import { click, clickFooterCheckbox, closed, dialogHost, footerCheckbox, openDialog, tick } from './helpers.js';

// The checkbox's place in the footer.
function optOut(): HTMLElement {
  return dialogHost()!.shadowRoot.querySelector<HTMLElement>('.check-box')!;
}

function checkOptOut(): void {
  clickFooterCheckbox();
}

describe('Don\'t ask again', () => {
  it('a link button follows the checkbox, before the other buttons', async () => {
    const dialogs = new DialogsController();
    const result = dialogs.decide({
      content: 'Save?',
      dontAskAgain: true,
      width: 'wide',
      buttons: { later: { text: 'Ask later', variant: 'link' } },
    });

    // The places are measured: not while the dialog still grows.
    const opened = await openDialog();
    await Promise.all(opened.getAnimations().map((animation) => animation.finished));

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

  it('the answer says whether the box was checked', async () => {
    const dialogs = new DialogsController();

    const checked = dialogs.confirm({ content: 'Move to the trash?', dontAskAgain: true });
    await openDialog();
    expect(optOut().hidden).toBe(false);
    expect(footerCheckbox().label).toBe('Don\'t ask again');
    checkOptOut();
    await click('OK');
    expect(await checked).toEqual({ canceled: false, action: 'confirm', data: undefined, dontAskAgain: true });
    await closed();

    // It asks again: what the user chose is the app's to keep.
    const unchecked = dialogs.confirm({ content: 'Move to the trash?', dontAskAgain: true });
    await openDialog();
    expect(footerCheckbox().checked).toBe(false);
    await click('OK');
    expect(await unchecked).toEqual({ canceled: false, action: 'confirm', data: undefined, dontAskAgain: false });
  });

  it('decide: with the answer given, No too; Cancel is no answer', async () => {
    const dialogs = new DialogsController();

    const declined = dialogs.decide({ content: 'Save?', dontAskAgain: true });
    await openDialog();
    checkOptOut();
    await click('No');
    expect(await declined).toMatchObject({ canceled: false, action: 'decline', dontAskAgain: true });
    await closed();

    const canceled = dialogs.decide({ content: 'Save?', dontAskAgain: true });
    await openDialog();
    checkOptOut();
    await click('Cancel');
    expect(await canceled).toEqual({ canceled: true, aborted: false });
  });

  it('a message says Don\'t show again; without the option there is no checkbox, and the answer says false', async () => {
    const dialogs = new DialogsController();

    const tip = dialogs.info({ content: 'Tip', dontAskAgain: true });
    await openDialog();
    expect(footerCheckbox().label).toBe('Don\'t show again');
    checkOptOut();
    await click('OK');
    expect(await tip).toMatchObject({ action: 'ok', dontAskAgain: true });
    await closed();

    const plain = dialogs.info({ content: 'x' });
    await openDialog();
    expect(optOut().hidden).toBe(true);
    await click('OK');
    expect(await plain).toMatchObject({ dontAskAgain: false });
  });

  it('a critical dialog has none', async () => {
    const dialogs = new DialogsController();

    const result = dialogs.confirm({ critical: true, content: 'Delete?', dontAskAgain: true });
    await openDialog();
    expect(optOut().hidden).toBe(true);
    await click('OK');
    expect(await result).toMatchObject({ canceled: false, dontAskAgain: false });
  });
});

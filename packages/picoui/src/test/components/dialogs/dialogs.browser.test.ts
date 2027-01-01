import { describe, expect, it, vi } from 'vitest';

import type { AppRootElement as AppRootType } from '../../../main/index.js';
import { AppRootElement, DialogsController } from '../../../main/index.js';
import {
  button,
  buttonLabels,
  click,
  closeButton,
  closed,
  dialogHost,
  nativeDialog,
  openDialog,
  press,
  showing,
  slotText,
  tick,
} from './helpers.js';

if (!customElements.get('test-dialogs-i18n-provider')) {
  customElements.define('test-dialogs-i18n-provider', class extends AppRootElement {});
}

const controller = () => new DialogsController();

// A node's text as assistive tech reads it: through the slots it forwards (the flat tree).
function flatText(node: Node): string {
  if (node instanceof HTMLSlotElement) {
    return node.assignedNodes().map(flatText).join('');
  }

  if (node.nodeType === Node.TEXT_NODE) {
    return node.textContent ?? '';
  }

  return [...node.childNodes].map(flatText).join('');
}

describe('message dialogs', () => {
  it('info: OK answers \'ok\'', async () => {
    const result = controller().info({ title: 'Hello', content: 'Text' });

    await openDialog();
    expect(buttonLabels()).toEqual(['OK']);
    await click('OK');

    expect(await result).toEqual({ canceled: false, action: 'ok', data: undefined, dontAskAgain: false });
    await closed();
  });

  it('Escape acknowledges a message (there is nothing to cancel)', async () => {
    const result = controller().warn({ content: 'Careful' });

    await openDialog();
    press('Escape');

    expect(await result).toEqual({ canceled: false, action: 'ok', data: undefined, dontAskAgain: false });
  });

  it('the dialog is modal and labelled by its title', async () => {
    const result = controller().info({ title: 'Hello', content: 'Text' });
    const dialog = await openDialog();

    expect(dialog.matches(':modal')).toBe(true);
    expect(dialog.getAttribute('aria-labelledby')).toBeTruthy();
    const label = (dialog.getRootNode() as ShadowRoot).getElementById(dialog.getAttribute('aria-labelledby')!);
    expect(flatText(label!).trim()).toBe('Hello');
    await click('OK');
    await result;
  });
});

describe('confirm and decide', () => {
  it('confirm: Confirm and Cancel', async () => {
    const dialogs = controller();
    const first = dialogs.confirm({ content: 'Continue?' });

    await openDialog();
    expect(buttonLabels()).toEqual(['OK', 'Cancel']);
    await click('OK');
    expect(await first).toEqual({ canceled: false, action: 'confirm', data: undefined, dontAskAgain: false });
    await closed();

    const second = dialogs.confirm({ content: 'Continue?' });
    await openDialog();
    await click('Cancel');
    expect(await second).toEqual({ canceled: true, aborted: false });
  });

  it('Escape and the close button cancel', async () => {
    const dialogs = controller();
    const byEscape = dialogs.confirm({ content: '?' });

    await openDialog();
    press('Escape');
    expect(await byEscape).toEqual({ canceled: true, aborted: false });
    await closed();

    const byClose = dialogs.confirm({ content: '?' });
    await openDialog();
    closeButton()!.click();
    expect(await byClose).toEqual({ canceled: true, aborted: false });
  });

  it('decide: Yes, No, Cancel', async () => {
    const result = controller().decide({ content: 'Save?' });

    await openDialog();
    expect(buttonLabels()).toEqual(['Yes', 'No', 'Cancel']);
    await click('No');

    expect(await result).toEqual({ canceled: false, action: 'decline', data: undefined, dontAskAgain: false });
  });

  it('decide with `answerRequired`: no Cancel, no close button, and Escape does nothing', async () => {
    const result = controller().decide({ content: 'Keep the draft?', answerRequired: true });

    await openDialog();
    expect(buttonLabels()).toEqual(['Yes', 'No']);
    expect(closeButton()!.hidden).toBe(true);

    press('Escape');
    await tick();
    expect(result.pending).toBe(true);
    expect(nativeDialog()!.open).toBe(true);

    await click('No');

    const answer = await result;

    expect(answer).toMatchObject({ canceled: false, action: 'decline' });
    if (answer.canceled) {
      // Canceled is only an abort then.
      const wasAborted: true = answer.aborted;

      void wasAborted;
    }
  });

  it('decide with `answerRequired`: an abort still ends it, and its own buttons are answers too', async () => {
    const dialogs = controller();
    const stopped = dialogs.decide({ content: '?', answerRequired: true });

    await openDialog();
    stopped.abort();
    expect(await stopped).toEqual({ canceled: true, aborted: true });
    await closed();

    const compared = dialogs.decide({
      content: '?',
      answerRequired: true,
      buttons: { compare: 'Show changes' },
    });

    await openDialog();
    expect(buttonLabels()).toEqual(['Yes', 'No', 'Show changes']);
    await click('Show changes');
    expect(await compared).toMatchObject({ canceled: false, action: 'compare' });

    const check = (): void => {
      // @ts-expect-error: there is no Cancel to name
      void dialogs.decide({ content: '?', answerRequired: true, buttons: { cancel: 'Later' } });
      // @ts-expect-error: only a decide dialog must be answered
      void dialogs.confirm({ content: '?', answerRequired: true });
    };

    expect(typeof check).toBe('function');
  });

  it('buttons relabel the built-in ones', async () => {
    const result = controller().confirm({
      critical: true,
      content: '?',
      buttons: { confirm: 'Delete', cancel: 'Keep' },
    });

    await openDialog();
    expect(buttonLabels()).toEqual(['Delete', 'Keep']);
    await click('Delete');
    expect(await result).toMatchObject({ action: 'confirm' });
  });

  it('other keys of buttons add buttons that answer with their key, between Cancel and the primary one', async () => {
    const result = controller().confirm({
      content: '?',
      buttons: { confirm: 'Publish', draft: 'Save draft', remove: { text: 'Delete', danger: true } },
    });

    await openDialog();
    // The footer is row-reverse: from the primary button at the end to Cancel at the start.
    expect(buttonLabels()).toEqual(['Publish', 'Delete', 'Save draft', 'Cancel']);
    await click('Save draft');
    expect(await result).toEqual({ canceled: false, action: 'draft', data: undefined, dontAskAgain: false });
  });

  it('a link button has the focus ring of the other buttons, on its edge', async () => {
    const result = controller().confirm({
      content: '?',
      buttons: { later: { text: 'Ask later', variant: 'link' }, compare: 'Show changes' },
    });

    await openDialog();

    const ringOf = (label: string) => {
      const inner = button(label).shadowRoot!.querySelector('button')!;

      inner.focus();

      const { outlineWidth, outlineOffset, outlineColor, borderRadius } = getComputedStyle(inner);

      return [outlineWidth, outlineOffset, outlineColor, borderRadius];
    };

    expect(ringOf('Ask later')).toEqual(ringOf('Show changes'));
    await click('Ask later');
    await result;
  });

  it('a link button stands at the start of the footer, the other buttons at its end', async () => {
    const result = controller().decide({
      content: '?',
      buttons: { later: { text: 'Ask later', variant: 'link' }, compare: 'Show changes' },
    });

    await openDialog();
    const left = (label: string) => button(label).getBoundingClientRect().left;
    const footer = button('Yes').parentElement!.getBoundingClientRect();

    expect(left('Ask later')).toBeLessThan(left('Cancel'));
    expect(left('Cancel')).toBeLessThan(left('Show changes'));
    expect(left('Show changes')).toBeLessThan(left('No'));
    expect(left('No')).toBeLessThan(left('Yes'));
    // The link at the very start, the primary button at the very end.
    expect(left('Ask later') - footer.left).toBeLessThan(30);
    expect(footer.right - button('Yes').getBoundingClientRect().right).toBeLessThan(30);
    // As high as the other buttons, only as wide as its text and padding.
    const inner = (label: string) => button(label).shadowRoot!.querySelector('button')!.getBoundingClientRect();

    expect(inner('Ask later').height).toBeCloseTo(inner('Cancel').height, 0);
    expect(getComputedStyle(button('Ask later').shadowRoot!.querySelector('button')!).minWidth).toBe('0px');
    await click('Ask later');
    expect(await result).toMatchObject({ action: 'later' });
  });

  it('decide: Cancel, the own buttons, No, Yes', async () => {
    const result = controller().decide({ content: '?', buttons: { compare: 'Show changes' } });

    await openDialog();
    expect(buttonLabels()).toEqual(['Yes', 'No', 'Show changes', 'Cancel']);
    await click('No');
    expect(await result).toMatchObject({ action: 'decline' });
  });

  it('update() changes the texts it gives, of built-in and own buttons; the others stay', async () => {
    const handle = controller().confirm({ content: '?', buttons: { confirm: 'Publish', draft: 'Save draft' } });

    await openDialog();
    handle.update({ buttons: { draft: 'Saving…' } });
    await vi.waitFor(() => expect(buttonLabels()).toEqual(['Publish', 'Saving…', 'Cancel']));
    handle.abort();
  });

  it('types: the action from the keys; a role the dialog lacks is an error', () => {
    // Only compiled: the type checker checks these lines.
    const check = (dialogs: ReturnType<typeof controller>) => {
      void dialogs.confirm({ buttons: { confirm: 'Publish', draft: 'Save draft' } }).then((result) => {
        if (!result.canceled) {
          const action: 'confirm' | 'draft' = result.action;
          void action;
        }
      });
      // @ts-expect-error: `decline` is no button of `confirm`
      void dialogs.confirm({ buttons: { decline: 'No' } });
      // @ts-expect-error: a built-in button takes only its text
      void dialogs.confirm({ buttons: { confirm: { text: 'Publish' } } });
    };
    expect(typeof check).toBe('function');
  });
});

describe('Enter', () => {
  it('in a field triggers the default (first) button', async () => {
    const input = document.createElement('input');
    const result = controller().confirm({ content: input });

    await openDialog();
    press('Enter', input);
    expect(await result).toMatchObject({ action: 'confirm' });
  });

  it('does nothing in a critical dialog', async () => {
    const input = document.createElement('input');
    const handle = controller().confirm({ critical: true, content: input });

    await openDialog();
    press('Enter', input);
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(handle.pending).toBe(true);
    handle.abort();
  });
});

describe('the handle', () => {
  it('abort() settles as aborted and closes', async () => {
    const handle = controller().confirm({ content: '?' });

    await openDialog();
    handle.abort();

    expect(await handle).toEqual({ canceled: true, aborted: true });
    expect(handle.pending).toBe(false);
    await closed();
  });

  it('an abortSignal settles as aborted, also one aborted before', async () => {
    const dialogs = controller();
    const signal = AbortSignal.abort();

    expect(await dialogs.confirm({ content: '?', abortSignal: signal })).toEqual({ canceled: true, aborted: true });

    const later = new AbortController();
    const handle = dialogs.confirm({ content: '?', abortSignal: later.signal });
    await openDialog();
    later.abort();
    expect(await handle).toEqual({ canceled: true, aborted: true });
  });

  it('update() changes an open dialog and keeps its content', async () => {
    const input = document.createElement('input');
    const handle = controller().confirm({ title: 'One', content: input });
    await openDialog();

    input.value = 'typed';
    handle.update({ title: 'Two', buttons: { confirm: 'Go' } });

    await vi.waitFor(() => expect(buttonLabels()).toEqual(['Go', 'Cancel']));
    expect(slotText('title')).toBe('Two');
    expect(input.isConnected).toBe(true);
    expect(input.value).toBe('typed');
    handle.abort();
  });
});

describe('scopes', () => {
  it('keep one modal surface between their dialogs', async () => {
    const scope = controller().scope();
    const first = scope.confirm({ content: 'first' });
    const dialog = await openDialog();

    await click('OK');
    await first;

    const second = scope.confirm({ content: 'second' });
    await showing('second');
    await click('Cancel');
    await second;

    expect(nativeDialog()).toBe(dialog);
    expect(dialog.open).toBe(true);
    scope.dispose();
    await closed();
  });

  it('dispose() settles an open dialog as aborted', async () => {
    const scope = controller().scope();
    const handle = scope.confirm({ content: '?' });

    await openDialog();
    scope.dispose();

    expect(await handle).toEqual({ canceled: true, aborted: true });
    await closed();
  });

  it('abortAll() settles the dialogs of every scope', async () => {
    const dialogs = controller();
    const handle = dialogs.confirm({ content: '?' });

    await openDialog();
    dialogs.abortAll();

    expect(await handle).toEqual({ canceled: true, aborted: true });
    await closed();
  });

  it('work with using', async () => {
    const dialogs = controller();
    let handle;
    {
      using scope = dialogs.scope();
      handle = scope.confirm({ content: '?' });
      await openDialog();
    }
    expect(await handle).toEqual({ canceled: true, aborted: true });
  });
});

describe('focus', () => {
  it('returns to the element focused before the dialog', async () => {
    const opener = document.createElement('button');
    document.body.append(opener);
    opener.focus();

    const result = controller().confirm({ content: '?' });
    await openDialog();
    expect(document.activeElement).not.toBe(opener);
    await click('Cancel');
    await result;
    await closed();

    expect(document.activeElement).toBe(opener);
  });
});

describe('an answered dialog that stays on screen in its scope', () => {
  it('disables its buttons and ignores Escape and the close button', async () => {
    const scope = controller().scope();
    const result = scope.confirm({ critical: true, content: 'Delete?', buttons: { confirm: 'Delete' } });

    await openDialog();
    await click('Delete');
    expect(await result).toMatchObject({ action: 'confirm' });

    // The app deletes now; the dialog is still there.
    await vi.waitFor(() => expect(button('Cancel').disabled).toBe(true));
    expect(nativeDialog()!.open).toBe(true);
    press('Escape');
    closeButton()!.click();
    await tick();
    expect(nativeDialog()!.open).toBe(true);

    // The next dialog of the scope has live buttons again.
    const next = scope.info({ content: 'Deleted.' });
    await showing('Deleted.');
    await vi.waitFor(() => expect(button('OK').disabled).toBe(false));
    await click('OK');
    await next;
    scope.dispose();
  });

  it('keeps the spinner of the button that answered', async () => {
    const scope = controller().scope();
    const result = scope.confirm({ critical: true, content: 'Delete?', buttons: { confirm: 'Delete' } });

    await openDialog();
    await click('Delete');
    await result;

    await vi.waitFor(() => expect(button('Delete').hasAttribute('data-loading')).toBe(true));
    expect(button('Delete').disabled).toBe(false);
    expect(button('Cancel').disabled).toBe(true);
    scope.dispose();
  });
});

describe('keyboard focus', () => {
  it('the buttons show a focus ring', async () => {
    const result = controller().confirm({ content: '?' });

    await openDialog();
    const ok = button('OK').shadowRoot!.querySelector('button')!;
    ok.focus({ focusVisible: true } as FocusOptions);
    await vi.waitFor(() => expect(getComputedStyle(ok).outlineStyle).toBe('solid'));
    await click('Cancel');
    await result;
  });
});

describe('i18n', () => {
  it('the texts of the provider\'s adapter, and a language change renders again', async () => {
    const listeners = new Set<() => void>();
    let language = 'en';
    const GERMAN: Record<string, string> = {
      dialogLabelClose: 'Schließen',
      dialogButtonOk: 'Gut',
      dialogButtonCancel: 'Abbrechen',
    };
    const provider = document.createElement('test-dialogs-i18n-provider') as AppRootType;

    provider.i18n = {
      currentLocale: () => language,
      translate: (namespace, key) => (namespace === 'ui' && language === 'de' ? (GERMAN[key] ?? null) : null),
      onChange: (listener) => {
        listeners.add(listener);
        return () => listeners.delete(listener);
      },
    };
    document.body.append(provider);

    const result = new DialogsController().confirm({ content: '?' });
    await openDialog();
    expect(closeButton()!.getAttribute('aria-label')).toBe('Close');
    expect(buttonLabels()).toEqual(['OK', 'Cancel']);

    language = 'de';
    listeners.forEach((listener) => listener());
    await vi.waitFor(() => expect(buttonLabels()).toEqual(['Gut', 'Abbrechen']));
    expect(closeButton()!.getAttribute('aria-label')).toBe('Schließen');

    await click('Abbrechen');
    await result;
    await closed();
    provider.remove();
  });
});

describe('critical', () => {
  it('the confirming button in the danger style, the host marked data-critical', async () => {
    const dialogs = controller();
    const result = dialogs.decide({ critical: true, content: '?' });

    await openDialog();
    expect(button('Yes').variant).toBe('primary');
    expect(button('Yes').danger).toBe(true);
    expect(button('No').variant).toBe('secondary');
    expect(dialogHost()!.hasAttribute('data-critical')).toBe(true);
    await click('Cancel');
    await result;
    await closed();

    const plain = dialogs.decide({ content: '?' });
    await openDialog();
    expect(button('Yes').variant).toBe('primary');
    expect(dialogHost()!.hasAttribute('data-critical')).toBe(false);
    await click('Cancel');
    await plain;
  });

  it('a critical form: Enter in a field submits nothing', async () => {
    const input = document.createElement('input');
    input.name = 'x';
    const handle = controller().form({ critical: true, content: input });

    await openDialog();
    press('Enter', input);
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(handle.pending).toBe(true);
    await click('OK');
    expect(await handle).toMatchObject({ canceled: false, action: 'confirm' });
  });
});

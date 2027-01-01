import { html } from 'lit';
import { describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { z } from 'zod';

import type { TextFieldElement } from '../../main/index.js';
import { DialogsController, FormController, ToastsController } from '../../main/lit/index.js';
import {
  buttonLabels,
  click,
  closed,
  dialogHost,
  form as formOf,
  noteText,
  openDialog,
} from '../components/dialogs/helpers.js';
import { deepAll } from '../deep-all.js';
import type { TestElement } from './helpers.js';
import { mount } from './helpers.js';

// A Lit element with its controllers, in an app root.
async function mountApp() {
  const root = document.createElement('ui-app-root');
  let dialogs: DialogsController | undefined;
  let toasts: ToastsController | undefined;

  document.body.append(root);

  const host = await mount((own) => {
    dialogs = new DialogsController(own);
    toasts = new ToastsController(own);

    return () => html`<p>App</p>`;
  }, root);

  return { root, host, dialogs: dialogs!, toasts: toasts! };
}

describe('the dialogs with Lit content', () => {
  it('are mounted in the host\'s provider, with templates in their places and the host as the listeners\' `this`', async () => {
    const { root, host, dialogs } = await mountApp();
    const seen: unknown[] = [];

    function listener(this: TestElement): void {
      seen.push(this);
    }

    const answer = dialogs.confirm({
      title: html`Delete <b>it</b>?`,
      content: html`<button class="more" @click=${listener}>More</button>`,
      icon: false,
    });

    await openDialog();
    expect(root.contains(dialogHost())).toBe(true);
    expect(root.querySelector('b')!.textContent).toBe('it');
    root.querySelector<HTMLElement>('.more')!.click();
    expect(seen).toEqual([host]);

    answer.abort();
    expect(await answer).toMatchObject({ aborted: true });
  });

  it('render a place again by `update()`, the same elements', async () => {
    const { root, dialogs } = await mountApp();
    const handle = dialogs.info({ content: html`<input class="field" data-step=${1}>` });

    await openDialog();

    const field = root.querySelector<HTMLInputElement>('.field')!;

    field.value = 'typed';
    handle.update({ content: html`<input class="field" data-step=${2}>` });
    // Another template: another element. The same one keeps what the user typed.
    const template = (step: number) => html`<input class="field" data-step=${step}>`;

    handle.update({ content: template(3) });
    const kept = root.querySelector<HTMLInputElement>('.field')!;

    kept.value = 'typed';
    handle.update({ content: template(4) });
    expect(root.querySelector('.field')).toBe(kept);
    expect([kept.value, kept.dataset['step']]).toEqual(['typed', '4']);
    handle.abort();
    await handle;
  });

  it('are aborted when their Lit element goes', async () => {
    const { host, dialogs } = await mountApp();
    const answer = dialogs.info({ content: html`<i>Info</i>` });

    await openDialog();
    host.remove();
    expect(await answer).toMatchObject({ aborted: true });
  });

  it('keep a form with `process` open until the save worked', async () => {
    const { dialogs } = await mountApp();
    let tries = 0;
    const handle = dialogs.form({
      title: 'New person',
      content: html`<ui-text-field name="name" value="Jane"></ui-text-field>`,
      buttons: { confirm: 'Create' },
      process: async () => {
        tries++;

        if (tries === 1) {
          throw new Error('The name is taken.');
        }
      },
      errorText: (error) => (error as Error).message,
    });

    await openDialog();
    await click('Create');
    await vi.waitFor(() => expect(noteText()).toBe('The name is taken.'));
    expect(handle.pending).toBe(true);

    await click('Create');

    const answer = await handle;

    expect(answer.canceled).toBe(false);
    expect(!answer.canceled && answer.data.string('name')).toBe('Jane');
    await closed();
  });

  it('answer with what `process` returned, and ask before the user\'s input is lost', async () => {
    const { dialogs } = await mountApp();
    const created = dialogs.form({
      title: 'New person',
      content: html`<ui-text-field name="name" value="Jane"></ui-text-field>`,
      process: ({ data }) => ({ id: 7, name: data.string('name', '') }),
    });

    await openDialog();
    await click('OK');

    const answer = await created;

    expect(answer).toMatchObject({ canceled: false, result: { id: 7, name: 'Jane' } });
    if (!answer.canceled) {
      const id: number = answer.result.id;

      expect(id).toBe(7);
    }

    await closed();

    const guarded = dialogs.form({
      title: 'New person',
      content: html`<ui-text-field name="name" value="Jane"></ui-text-field>`,
      confirmDiscard: true,
    });

    await openDialog();
    await userEvent.click(
      formOf()!.querySelector<TextFieldElement>('ui-text-field')!.shadowRoot!.querySelector('input')!,
    );
    await userEvent.keyboard('{End}!');
    await click('Cancel');
    await vi.waitFor(() => expect(buttonLabels()).toEqual(['Discard', 'Keep editing']));
    await click('Discard');
    expect(await guarded).toEqual({ canceled: true, aborted: false });
    await closed();
  });

  it('have a form of a `FormController`, which the dialog\'s loop asks', async () => {
    const { root, host, dialogs } = await mountApp();
    const onSubmit = vi.fn();
    const form = new FormController(host, z.object({ first: z.string().optional(), name: z.string() }), { onSubmit });

    const handle = dialogs.formAttempts({
      title: 'New person',
      nativeValidation: false,
      content: html`
        <ui-text-field id="first" ${form.field.first}></ui-text-field>
        <ui-text-field id="name" label="Name" ${form.field.name}></ui-text-field>
      `,
      buttons: { confirm: 'Create' },
    });

    void (async () => {
      for await (const attempt of handle) {
        const result = await form.requestSubmit();

        if (result.ok) {
          attempt.accept();
        } else {
          attempt.reject(result.error);
        }
      }
    })();

    await openDialog();

    const name = root.querySelector<TextFieldElement>('#name')!;

    expect(formOf()).toBe(name.form);
    await click('Create');
    await vi.waitFor(() => expect(name.error).toBe('Please fill in this field.'));
    await vi.waitFor(() => expect(document.activeElement).toBe(name));

    const input = name.shadowRoot!.querySelector('input')!;

    input.value = 'Jane';
    input.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    await click('Create');
    expect(await handle).toMatchObject({ canceled: false });
    expect(onSubmit).toHaveBeenCalledExactlyOnceWith({ name: 'Jane' });
    await closed();
  });
});

describe('the toasts with Lit content', () => {
  it('are in the host\'s provider, a template in place of another by `set()`', async () => {
    const { root, toasts } = await mountApp();
    const onUndo = vi.fn();
    const handle = toasts.info({
      message: html`<b class="message">Archived</b>`,
      actions: [{ label: html`<i class="undo">Undo</i>`, onClick: onUndo }],
    });

    await vi.waitFor(() => expect(deepAll('.message').map((each) => each.textContent)).toEqual(['Archived']));
    expect(root.querySelector('.message')).not.toBeNull();
    deepAll<HTMLElement>('.undo')[0]!.click();
    expect(onUndo).toHaveBeenCalledOnce();

    toasts.dismissAll();
    handle.dismiss();
    toasts.success('Saved');
    await vi.waitFor(() => expect(root.textContent).toContain('Saved'));

    toasts.destroy();
    expect(root.textContent).not.toContain('Saved');
  });
});

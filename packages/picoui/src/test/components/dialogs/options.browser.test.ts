import { describe, expect, it, vi } from 'vitest';

import { h } from '../../../main/components/dialogs/dom.js';
import type { AppRootElement as AppRootType } from '../../../main/index.js';
import { AppRootElement, DialogsController } from '../../../main/index.js';
import { createTheme } from '../../../main/themes/index.js';
import {
  button,
  click,
  closed,
  dialogHost,
  nativeDialog,
  openDialog,
  shellRoot,
  showing,
  slotText,
} from './helpers.js';

if (!customElements.get('test-dialogs-provider')) {
  customElements.define('test-dialogs-provider', class extends AppRootElement {});
}

describe('dialog options', () => {
  it('maximizable: the button toggles data-maximized', async () => {
    const result = new DialogsController().info({ content: 'x', maximizable: true });

    await openDialog();
    const maximize = shellRoot()!.querySelector<HTMLElement>('[part="maximize"]')!;
    expect(maximize.getAttribute('aria-label')).toBe('Maximize');

    maximize.click();
    await vi.waitFor(() => expect(dialogHost()!.hasAttribute('data-maximized')).toBe(true));
    expect(maximize.getAttribute('aria-label')).toBe('Restore');
    maximize.click();
    await vi.waitFor(() => expect(dialogHost()!.hasAttribute('data-maximized')).toBe(false));

    await click('OK');
    await result;
  });

  it('details: collapsed below the content, opened by its toggle', async () => {
    const result = new DialogsController().error({
      content: 'Save failed.',
      details: 'HTTP 500\nInternal Server Error',
    });

    await openDialog();
    const details = dialogHost()!.shadowRoot.querySelector<HTMLDetailsElement>('details.details')!;
    expect(details.hidden).toBe(false);
    expect(details.open).toBe(false);
    expect(details.querySelector('summary')!.textContent!.trim()).toBe('Details');
    expect(slotText('details')).toBe('HTTP 500\nInternal Server Error');

    const toggle = details.querySelector('summary')!;
    toggle.click();
    expect(details.open).toBe(true);
    expect(details.hasAttribute('data-expanded')).toBe(true);

    // Closing: still open while its height animates away, then closed.
    toggle.click();
    expect(details.hasAttribute('data-expanded')).toBe(false);
    expect(details.open).toBe(true);
    await vi.waitFor(() => expect(details.open).toBe(false));

    await click('OK');
    await result;
  });

  it('details: copied as text, markup also as HTML', async () => {
    const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue();
    const write = vi.spyOn(navigator.clipboard, 'write').mockResolvedValue();
    const dialogs = new DialogsController();
    const copyButton = () => dialogHost()!.shadowRoot.querySelector<HTMLElement>('.details-copy')!;

    const text = dialogs.error({ content: 'x', details: 'line 1\nline 2' });
    await openDialog();
    dialogHost()!.shadowRoot.querySelector('summary')!.click();
    expect(copyButton().textContent!.trim()).toBe('Copy');
    copyButton().click();
    await vi.waitFor(() => expect(copyButton().textContent!.trim()).toBe('Copied'));
    expect(writeText).toHaveBeenCalledWith('line 1\nline 2');
    await click('OK');
    await text;
    await closed();

    const markup = dialogs.warn({ content: 'x', details: h('ul', null, h('li', null, 'a'), h('li', null, 'b')) });
    await openDialog();
    dialogHost()!.shadowRoot.querySelector('summary')!.click();
    copyButton().click();
    await vi.waitFor(() => expect(write).toHaveBeenCalledOnce());
    const item = write.mock.calls[0]![0][0]!;
    expect(item.types).toEqual(['text/plain', 'text/html']);
    expect(await (await item.getType('text/plain')).text()).toBe('a\nb');
    expect(await (await item.getType('text/html')).text()).toBe('<ul><li>a</li><li>b</li></ul>');
    await click('OK');
    await markup;

    writeText.mockRestore();
    write.mockRestore();
  });

  it('details: hidden without any, and never in a form', async () => {
    const dialogs = new DialogsController();
    const message = dialogs.info({ content: 'x' });

    await openDialog();
    expect(dialogHost()!.shadowRoot.querySelector<HTMLDetailsElement>('details.details')!.hidden).toBe(true);
    await click('OK');
    await message;

    const form = dialogs.form({ content: h('input', { name: 'x' }) });
    await openDialog();
    form.update({ details: 'ignored' });
    await vi.waitFor(() => expect(slotText('details')).toBe(''));
    expect(dialogHost()!.shadowRoot.querySelector<HTMLDetailsElement>('details.details')!.hidden).toBe(true);
    form.abort();
    await form;
  });

  it('details: the next dialog of a scope starts with them closed', async () => {
    using scope = new DialogsController().scope();
    const first = scope.warn({ content: 'First', details: 'a' });

    await openDialog();
    const details = (): HTMLDetailsElement =>
      dialogHost()!.shadowRoot.querySelector<HTMLDetailsElement>('details.details')!;
    details().querySelector('summary')!.click();
    expect(details().open).toBe(true);
    await click('OK');
    await first;

    const second = scope.warn({ content: 'Second', details: 'b' });
    await showing('Second');
    expect(details().open).toBe(false);
    await click('OK');
    await second;
  });

  it('headerActions: the app\'s controls before the close button, gone without any and while a question is asked', async () => {
    const dialogs = new DialogsController();
    const action = h('button', { type: 'button' }, 'Refresh');
    const form = dialogs.formAttempts({
      title: 'Edit',
      headerActions: action,
      content: h('input', { name: 'name' }),
      guardClose: true,
    });

    await openDialog();
    const actions = dialogHost()!.shadowRoot.querySelector<HTMLElement>('.header-actions')!;
    const closeBox = shellRoot()!.querySelector<HTMLElement>('.header-buttons')!.getBoundingClientRect();

    expect(action.assignedSlot?.parentElement ?? action.parentElement!.assignedSlot?.parentElement).toBe(actions);
    expect(action.getBoundingClientRect().width).toBeGreaterThan(0);
    expect(action.getBoundingClientRect().right).toBeLessThanOrEqual(closeBox.left);
    // A line between them and the close button, only while they are there.
    const buttons = shellRoot()!.querySelector('.header-buttons')!;
    const line = () => getComputedStyle(buttons, '::before').content;

    expect(line()).not.toBe('none');

    // A question has only its answers.
    void (async () => {
      for await (const attempt of form) {
        if (attempt.kind === 'close') {
          (await attempt.askDiscard()) ? attempt.accept() : attempt.reject();
        } else {
          attempt.accept();
        }
      }
    })();
    await click('Cancel');
    await vi.waitFor(() => expect(action.getBoundingClientRect().width).toBe(0));
    await click('Keep editing');
    await vi.waitFor(() => expect(action.getBoundingClientRect().width).toBeGreaterThan(0));

    // Taken away by an update.
    form.update({ headerActions: null });
    await vi.waitFor(() => expect(actions.hidden).toBe(true));
    expect(line()).toBe('none');

    await click('Cancel');
    await click('Discard');
    await form;
    await closed();
  });

  it('surface drawer: at the inline end, full height', async () => {
    const result = new DialogsController().info({ content: 'x', surface: 'drawer' });

    const dialog = await openDialog();
    await vi.waitFor(() => {
      const box = dialog.getBoundingClientRect();
      expect(Math.round(box.right)).toBe(document.documentElement.clientWidth);
      expect(Math.round(box.height)).toBe(innerHeight);
    });
    await click('OK');
    await result;
  });

  it('icon: a dialog\'s own content, or none', async () => {
    const dialogs = new DialogsController();
    const hasIcon = () => (dialogHost()?.querySelector('[slot="icon"]')?.childNodes.length ?? 0) > 0;

    const own = dialogs.info({ content: 'x', icon: h('i', null, '!') });
    await openDialog();
    await vi.waitFor(() => expect(dialogHost()?.querySelector('[slot="icon"]')?.textContent).toBe('!'));
    await click('OK');
    await own;
    await closed();

    const none = dialogs.confirm({ content: 'x', icon: false });
    await openDialog();
    expect(hasIcon()).toBe(false);
    await click('Cancel');
    await none;
  });

  it('icon: the built-in one by default for messages and questions, none in a form', async () => {
    const hasIcon = () => (dialogHost()?.querySelector('[slot="icon"]')?.childNodes.length ?? 0) > 0;
    const dialogs = new DialogsController();

    const message = dialogs.warn({ content: 'x' });
    await openDialog();
    expect(hasIcon()).toBe(true);
    await click('OK');
    await message;
    await closed();

    const input = dialogs.form({ content: h('input', { name: 'x' }) });
    await openDialog();
    expect(hasIcon()).toBe(false);
    await click('Cancel');
    await input;
  });

  it('styles: scoped to the content', async () => {
    const result = new DialogsController().confirm({
      content: h('p', { class: 'x' }, 'x'),
      styles: '.x { color: rgb(4, 5, 6); }',
    });

    await openDialog();
    expect(getComputedStyle(dialogHost()!.querySelector('.x')!).color).toBe('rgb(4, 5, 6)');
    await click('Cancel');
    await result;
  });

  it('the provider\'s theme: the dialog and its buttons have it, and follow its change', async () => {
    const provider = document.createElement('test-dialogs-provider') as AppRootType;
    provider.theme = createTheme({ accentColor: 'rgb(1, 2, 3)', backgroundColor: 'rgb(7, 8, 9)' });
    document.body.append(provider);

    const result = new DialogsController().confirm({ content: 'x' });

    await openDialog();
    expect(provider.querySelector('[id^="internal-dialog-"]')).not.toBeNull();
    const inner = () => button('OK').shadowRoot!.querySelector('button')!;
    expect(getComputedStyle(inner()).backgroundColor).toBe('rgb(1, 2, 3)');
    expect(getComputedStyle(nativeDialog()!).backgroundColor).toBe('rgb(7, 8, 9)');

    provider.theme = createTheme({ accentColor: 'rgb(3, 2, 1)', backgroundColor: 'rgb(9, 8, 7)' });
    await vi.waitFor(() => expect(getComputedStyle(nativeDialog()!).backgroundColor).toBe('rgb(9, 8, 7)'));
    expect(getComputedStyle(inner()).backgroundColor).toBe('rgb(3, 2, 1)');

    await click('Cancel');
    await result;
    await closed();
    provider.remove();
  });

  it('without a host: the first shown provider of the page, else the body', async () => {
    const hidden = document.createElement('div');
    hidden.hidden = true;
    hidden.append(document.createElement('test-dialogs-provider'));
    document.body.append(hidden);

    const first = new DialogsController().info({ content: 'x' });
    await openDialog();
    expect(document.querySelector('body > [id^="internal-dialog-"]')).not.toBeNull();
    await click('OK');
    await first;
    await closed();

    const provider = document.createElement('test-dialogs-provider');
    document.body.append(provider);

    const second = new DialogsController().info({ content: 'x' });
    await openDialog();
    expect(provider.querySelector(':scope > [id^="internal-dialog-"]')).not.toBeNull();
    await click('OK');
    await second;
  });

  it('host: the dialog goes into the provider the host is in, across shadow roots', async () => {
    const provider = document.createElement('test-dialogs-provider');
    const outer = document.createElement('div');
    const host = document.createElement('span');

    outer.attachShadow({ mode: 'open' }).append(host);
    provider.append(outer);
    const other = document.createElement('test-dialogs-provider');
    document.body.append(other, provider);

    const result = new DialogsController(host).info({ content: 'x' });

    await openDialog();
    expect(provider.querySelector(':scope > [id^="internal-dialog-"]')).not.toBeNull();
    await click('OK');
    await result;
    await closed();
    other.remove();
    provider.remove();
  });

  it('host of controllers: its open dialogs are aborted when it is disconnected', async () => {
    const controllers: { hostDisconnected?(): void }[] = [];
    const host = Object.assign(document.createElement('div'), {
      addController: (controller: { hostDisconnected?(): void }) => controllers.push(controller),
    });

    document.body.append(host);

    const result = new DialogsController(host).confirm({ content: 'x' });

    await openDialog();
    controllers.forEach((controller) => controller.hostDisconnected?.());

    expect(await result).toMatchObject({ canceled: true, aborted: true });
    await closed();
    host.remove();
  });
});

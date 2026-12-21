import { afterEach, expect, vi } from 'vitest';

import type { ButtonElement, CheckboxElement } from '../../../main/index.js';

// Every test starts with an empty page: no dialog, no scroll lock left behind.
afterEach(() => {
  document.body.replaceChildren();
  document.documentElement.removeAttribute('style');
  document.body.removeAttribute('style');
});

// Finding and driving a dialog on screen through its shadow DOM, as a user would.

type DialogHost = HTMLElement & { shadowRoot: ShadowRoot };

// The scope's element: the adapter renders it into the scope's container.
function dialogHost(): DialogHost | null {
  return document.querySelector<DialogHost>('[id^="internal-dialog-"] > *');
}

// The scope's element is built on the dialog element (`<ui-dialog>`), in its shadow root: the
// surface, the header's own buttons.
function shellRoot(): ShadowRoot | null {
  return dialogHost()?.shadowRoot.querySelector('.shell')?.shadowRoot ?? null;
}

function nativeDialog(): HTMLDialogElement | null {
  return shellRoot()?.querySelector('dialog') ?? null;
}

// Waits until a dialog is open and its buttons are rendered.
async function openDialog(): Promise<HTMLDialogElement> {
  await vi.waitFor(() => {
    const dialog = nativeDialog();
    expect(dialog?.open).toBe(true);
    expect(buttons().length).toBeGreaterThan(0);
  });
  return nativeDialog()!;
}

function buttons(): ButtonElement[] {
  return [...(dialogHost()?.shadowRoot.querySelectorAll<ButtonElement>('.action-button') ?? [])];
}

function buttonLabels(): string[] {
  return buttons().map((button) => button.textContent?.trim() ?? '');
}

function button(label: string): ButtonElement {
  const found = buttons().find((b) => b.textContent?.trim() === label);
  if (!found) {
    throw new Error(`No button "${label}" (${buttonLabels().join(', ')})`);
  }
  return found;
}

async function click(label: string): Promise<void> {
  await vi.waitFor(() => button(label));
  button(label).click();
}

// The footer's checkbox (the opt-out or "Create another"): the package's checkbox element.
function footerCheckbox(): CheckboxElement {
  return dialogHost()!.shadowRoot.querySelector<CheckboxElement>('.check-box .check')!;
}

// A click on the footer's checkbox, as the user's.
function clickFooterCheckbox(): void {
  footerCheckbox().shadowRoot!.querySelector('input')!.click();
}

function closeButton(): HTMLElement | null {
  return shellRoot()?.querySelector<HTMLElement>('[part="close"]') ?? null;
}

// A key on the dialog, as the browser dispatches it to the focused element.
function press(key: string, target: Element = nativeDialog()!): void {
  target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, composed: true, cancelable: true }));
}

// Waits until the scope's container is gone (the dialog closed and its exit animation ran).
async function closed(): Promise<void> {
  await vi.waitFor(() => expect(document.querySelector('[id^="internal-dialog-"]')).toBeNull(), { timeout: 3000 });
}

// The form element rendered by the adapter in the light DOM.
function form(): HTMLFormElement | null {
  return dialogHost()?.querySelector('form') ?? null;
}

function noteText(): string {
  return dialogHost()?.shadowRoot.querySelector('.note-text')?.textContent?.trim() ?? '';
}

// The text of a slot's light DOM (the adapter's wrapper with that slot name).
function slotText(name: string): string {
  return dialogHost()?.querySelector(`[slot="${name}"]`)?.textContent?.trim() ?? '';
}

// Waits until the content on screen is the given text (e.g. the next dialog of a scope, after its swap).
async function showing(content: string): Promise<void> {
  await vi.waitFor(() => expect(slotText('content')).toBe(content), { timeout: 3000 });
}

// Settles pending promises and timers of zero delay.
const tick = () => new Promise((resolve) => setTimeout(resolve, 0));

export {
  button,
  buttonLabels,
  buttons,
  click,
  clickFooterCheckbox,
  closeButton,
  closed,
  dialogHost,
  footerCheckbox,
  form,
  nativeDialog,
  noteText,
  openDialog,
  press,
  shellRoot,
  showing,
  slotText,
  tick,
};

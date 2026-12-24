import { afterEach, expect, vi } from 'vitest';

import type { ButtonElement } from 'picoui';

export { click, closed, noteText, openDialog };

// Finding and driving a dialog on screen through its shadow DOM, as a user would.

afterEach(() => {
  document.body.replaceChildren();
  document.documentElement.removeAttribute('style');
  document.body.removeAttribute('style');
});

const hostOf = () => document.querySelector<HTMLElement>('[id^="internal-dialog-"] > *');

const buttons = () => [...(hostOf()?.shadowRoot!.querySelectorAll<ButtonElement>('.action-button') ?? [])];

async function openDialog(): Promise<void> {
  await vi.waitFor(() => {
    expect(hostOf()?.shadowRoot!.querySelector('.shell')?.shadowRoot!.querySelector('dialog')?.open).toBe(true);
    expect(buttons().length).toBeGreaterThan(0);
  });
}

async function click(label: string): Promise<void> {
  const button = await vi.waitFor(() => {
    const found = buttons().find((each) => each.textContent.trim() === label);

    expect(found).toBeDefined();

    return found!;
  });

  button.click();
}

async function closed(): Promise<void> {
  await vi.waitFor(() => expect(hostOf()).toBeNull(), { timeout: 3000 });
}

function noteText(): string {
  return hostOf()?.shadowRoot!.querySelector('.note-text')?.textContent.trim() ?? '';
}

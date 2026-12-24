import { describe, expect, it, vi } from 'vitest';

import { addTypePreviews } from '../../explorer/api/type-preview.js';

const wait = (time: number) => new Promise((resolve) => setTimeout(resolve, time));

// The card, once a preview showed it.
const card = () => document.querySelector<HTMLElement>('.explorer-type-preview');
const isShown = () => card()?.matches(':popover-open') === true;

function mount(): HTMLAnchorElement {
  const root = document.createElement('div');

  root.innerHTML =
    '<p>A <a href="#home/specs/elements/badge/badge-element/BadgeTone">BadgeTone</a> and <a href="#elsewhere">x</a>.</p>';
  document.body.replaceChildren(root);
  addTypePreviews(root);

  return root.querySelector('a')!;
}

const over = (target: Element) =>
  target.dispatchEvent(new PointerEvent('pointerover', { bubbles: true, pointerType: 'mouse' }));

const out = (target: Element, to: Element | null = null) =>
  target.dispatchEvent(new PointerEvent('pointerout', { bubbles: true, pointerType: 'mouse', relatedTarget: to }));

describe('a type\'s preview', () => {
  it('shows the declaration beside its link once the pointer rested on it, and goes when it leaves', async () => {
    const link = mount();

    over(link);
    await wait(100);
    expect(isShown()).toBe(false);

    // The first one loads the previews, which may take longer than the delay.
    await vi.waitFor(() => expect(isShown()).toBe(true), { timeout: 10_000 });
    expect(card()!.querySelector('.explorer-type-preview__path')!.textContent).toBe(
      'elements/badge/badge-element › BadgeTone',
    );
    expect(card()!.querySelector('code')!.textContent).toContain(
      'type BadgeTone = \'neutral\' | \'info\' | \'success\' | \'warning\' | \'danger\';',
    );
    expect(card()!.querySelector('code')!.textContent).toContain('The color of a badge');

    // Below the link.
    expect(card()!.getBoundingClientRect().top).toBeGreaterThanOrEqual(link.getBoundingClientRect().bottom);

    // On its way to the card it stays; leaving the card hides it.
    out(link, card());
    card()!.dispatchEvent(new PointerEvent('pointerenter'));
    await wait(300);
    expect(isShown()).toBe(true);

    card()!.dispatchEvent(new PointerEvent('pointerleave'));
    await wait(300);
    expect(isShown()).toBe(false);
  });

  it('goes on a press and on Escape; a link to no declaration shows none', async () => {
    const link = mount();

    over(link);
    await vi.waitFor(() => expect(isShown()).toBe(true), { timeout: 10_000 });

    link.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(isShown()).toBe(false);

    over(link);
    await wait(600);
    link.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    expect(isShown()).toBe(false);

    over(document.querySelector('a[href="#elsewhere"]')!);
    await wait(600);
    expect(isShown()).toBe(false);
  });
});

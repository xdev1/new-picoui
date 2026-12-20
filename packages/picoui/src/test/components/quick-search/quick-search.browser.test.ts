import { describe, expect, it } from 'vitest';

import { QuickSearchElement } from '../../../main/index.js';

customElements.define('browser-quick-search', class extends QuickSearchElement {});

const settle = () => new Promise((resolve) => setTimeout(resolve, 50));

function mount(html: string): QuickSearchElement {
  document.body.innerHTML = html;

  const search = document.querySelector<QuickSearchElement>('browser-quick-search')!;

  search.items = [{ id: 'home', label: 'Home' }, { id: 'boards', label: 'Boards', group: 'Meetings' }];

  return search;
}

const dialogOf = (search: QuickSearchElement) => search.shadowRoot!.querySelector('dialog')!;
const inputOf = (search: QuickSearchElement) => search.shadowRoot!.querySelector<HTMLInputElement>('[part="input"]')!;

function pressOnPage(init: KeyboardEventInit): void {
  document.body.dispatchEvent(
    new KeyboardEvent('keydown', { bubbles: true, composed: true, cancelable: true, ...init }),
  );
}

describe('QuickSearchElement in the browser', () => {
  it('opens a modal dialog with the focus in its field, and gives the focus back when it closes', async () => {
    const search = mount('<button type="button">Search</button><browser-quick-search></browser-quick-search>');
    const button = document.querySelector('button')!;

    button.focus();
    search.open = true;
    await settle();

    expect(dialogOf(search).matches(':modal')).toBe(true);
    expect(search.shadowRoot!.activeElement).toBe(inputOf(search));

    search.open = false;
    await settle();

    expect(dialogOf(search).open).toBe(false);
    expect(document.activeElement).toBe(button);
  });

  it('opens over its anchor: at its top edge, centered in its width', async () => {
    const search = mount(`
      <div style="height: 60px"></div>
      <main style="margin-left: 200px; height: 300px"></main>
      <browser-quick-search></browser-quick-search>
    `);
    const main = document.querySelector('main')!;

    search.anchor = main;
    search.open = true;
    // It moves down a bit while it fades in.
    await new Promise((resolve) => setTimeout(resolve, 250));

    const anchor = main.getBoundingClientRect();
    const dialog = dialogOf(search).getBoundingClientRect();

    expect(Math.round(dialog.top)).toBe(Math.round(anchor.top));
    expect(Math.round(dialog.left + dialog.width / 2)).toBe(Math.round(anchor.left + anchor.width / 2));

    // Without one again: the stylesheet's place.
    search.anchor = null;
    await settle();

    expect([dialogOf(search).style.marginTop, dialogOf(search).style.left, dialogOf(search).style.right]).toEqual([
      '',
      '',
      '',
    ]);

    search.open = false;
  });

  it('is dark in every color scheme with the dark appearance', async () => {
    const search = mount('<browser-quick-search appearance="dark"></browser-quick-search>');

    search.open = true;
    await settle();

    expect(getComputedStyle(dialogOf(search)).colorScheme).toBe('dark');
    expect(getComputedStyle(dialogOf(search)).backgroundColor).toBe('rgb(39, 42, 47)');

    search.open = false;
  });

  it('adds no box to its container', () => {
    const search = mount(
      '<div style="display: flex; gap: 20px"><i>a</i><browser-quick-search></browser-quick-search><i>b</i></div>',
    );
    const [first, second] = [...document.querySelectorAll('i')];

    expect(search.getBoundingClientRect().width).toBe(0);
    expect(Math.round(second!.getBoundingClientRect().left - first!.getBoundingClientRect().right)).toBe(20);
  });

  it('closes by a click on the backdrop, not by one in the dialog', async () => {
    const search = mount('<browser-quick-search open></browser-quick-search>');

    await settle();
    inputOf(search).click();

    expect(search.open).toBe(true);

    dialogOf(search).click();

    expect(search.open).toBe(false);
  });

  it('takes its shortcut only in a part of the page that is shown', async () => {
    const search = mount('<section hidden><browser-quick-search></browser-quick-search></section>');
    const section = document.querySelector('section')!;

    pressOnPage({ key: 'k', ctrlKey: true });

    expect(search.open).toBe(false);

    section.hidden = false;
    pressOnPage({ key: 'k', ctrlKey: true });
    await settle();

    expect(search.open).toBe(true);
    expect(dialogOf(search).matches(':modal')).toBe(true);
  });

  it('opens only the first of several with one shortcut', () => {
    mount('<browser-quick-search></browser-quick-search><browser-quick-search></browser-quick-search>');

    const [first, second] = [...document.querySelectorAll<QuickSearchElement>('browser-quick-search')];

    pressOnPage({ key: 'k', ctrlKey: true });

    expect([first!.open, second!.open]).toEqual([true, false]);
  });
});

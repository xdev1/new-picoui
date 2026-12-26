import { afterEach, describe, expect, it, vi } from 'vitest';

import { TileElement } from '../../../main/index.js';

customElements.define('plain-tile', class extends TileElement {});

afterEach(() => {
  document.body.replaceChildren();
  vi.restoreAllMocks();
});

function mount(html: string): TileElement {
  document.body.innerHTML = html;

  return document.body.firstElementChild as TileElement;
}

const one = (tile: TileElement, selector: string) => tile.shadowRoot!.querySelector<HTMLElement>(selector);

const buttonOf = (tile: TileElement) => tile.shadowRoot!.querySelector('button')!;

const settle = () => new Promise((resolve) => setTimeout(resolve));

describe('TileElement', () => {
  it('is one button with its heading and its description, named and described by them', () => {
    const tile = mount('<plain-tile heading="Members" description="Add people."></plain-tile>');
    const button = buttonOf(tile);

    expect(button.type).toBe('button');
    expect(one(tile, '[part="heading"]')!.textContent).toBe('Members');
    expect(one(tile, '[part="description"]')!.textContent).toBe('Add people.');
    expect(button.getAttribute('aria-labelledby')).toBe(one(tile, '[part="heading"]')!.id);
    expect(button.getAttribute('aria-describedby')).toBe(one(tile, '[part="description"]')!.id);

    tile.description = '';

    expect(one(tile, '[part="description"]')).toBeNull();
    expect(buttonOf(tile).hasAttribute('aria-describedby')).toBe(false);
  });

  it('shows the heading\'s initials in a frame without an icon, and the icon of its slot', async () => {
    const tile = mount('<plain-tile heading="Audit log"></plain-tile>');
    const icon = one(tile, '[part="icon"]')!;

    expect(icon.querySelector('slot')!.textContent).toBe('AL');
    expect(icon.hasAttribute('data-filled')).toBe(false);
    expect(icon.getAttribute('aria-hidden')).toBe('true');

    const filled = mount('<plain-tile heading="Members"><svg slot="icon"></svg></plain-tile>');

    expect(one(filled, '[part="icon"]')!.hasAttribute('data-filled')).toBe(true);

    filled.querySelector('svg')!.remove();
    await settle();

    expect(one(filled, '[part="icon"]')!.hasAttribute('data-filled')).toBe(false);
  });

  it('has room for the slot `end` only with content, which then describes it too', () => {
    const tile = mount('<plain-tile heading="Invoices" description="This year\'s."></plain-tile>');

    expect(one(tile, '.end')!.hidden).toBe(true);

    const filled = mount(
      '<plain-tile heading="Invoices" description="This year\'s."><b slot="end">2 open</b></plain-tile>',
    );

    expect(one(filled, '.end')!.hidden).toBe(false);
    expect(buttonOf(filled).getAttribute('aria-describedby')).toBe(
      `${one(filled, '[part="description"]')!.id} ${one(filled, '.end')!.id}`,
    );
  });

  it('with an `href`, a click fires `navigate`, and opens the page unless it was canceled', () => {
    const assign = vi.fn();

    vi.stubGlobal('location', { ...window.location, assign });

    const tile = mount('<plain-tile heading="Members" href="/members"></plain-tile>');
    const hrefs: string[] = [];

    tile.addEventListener('navigate', (event) => hrefs.push(event.detail.href));
    buttonOf(tile).click();

    expect(hrefs).toEqual(['/members']);
    expect(assign).toHaveBeenCalledWith('/members');

    tile.addEventListener('navigate', (event) => event.preventDefault());
    buttonOf(tile).click();

    expect(hrefs).toEqual(['/members', '/members']);
    expect(assign).toHaveBeenCalledTimes(1);

    vi.unstubAllGlobals();
  });

  it('without an `href`, a click is only a click', () => {
    const tile = mount('<plain-tile heading="Empty board"></plain-tile>');
    const navigate = vi.fn();
    const click = vi.fn();

    tile.addEventListener('navigate', navigate);
    tile.addEventListener('click', click);
    buttonOf(tile).click();

    expect(click).toHaveBeenCalledTimes(1);
    expect(navigate).not.toHaveBeenCalled();
  });

  it('disabled, takes no click, also not one on its slotted content', () => {
    const tile = mount('<plain-tile heading="Billing" href="/billing" disabled><b slot="end">1</b></plain-tile>');
    const click = vi.fn();
    const navigate = vi.fn();

    tile.addEventListener('click', click);
    tile.addEventListener('navigate', navigate);

    expect(buttonOf(tile).disabled).toBe(true);

    tile.querySelector('b')!.click();

    expect(click).not.toHaveBeenCalled();
    expect(navigate).not.toHaveBeenCalled();
  });
});

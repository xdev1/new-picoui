import { afterEach, describe, expect, it, vi } from 'vitest';

import { CardButtonElement } from '../../../main/index.js';

customElements.define('plain-card-button', class extends CardButtonElement {});

afterEach(() => {
  document.body.replaceChildren();
  vi.restoreAllMocks();
});

function mount(html: string): CardButtonElement {
  document.body.innerHTML = html;

  return document.body.firstElementChild as CardButtonElement;
}

const one = (cardButton: CardButtonElement, selector: string) =>
  cardButton.shadowRoot!.querySelector<HTMLElement>(selector);

const buttonOf = (cardButton: CardButtonElement) => cardButton.shadowRoot!.querySelector('button')!;

const settle = () => new Promise((resolve) => setTimeout(resolve));

describe('CardButtonElement', () => {
  it('is one button with its heading and its description, named and described by them', () => {
    const cardButton = mount('<plain-card-button heading="Members" description="Add people."></plain-card-button>');
    const button = buttonOf(cardButton);

    expect(button.type).toBe('button');
    expect(one(cardButton, '[part="heading"]')!.textContent).toBe('Members');
    expect(one(cardButton, '[part="description"]')!.textContent).toBe('Add people.');
    expect(button.getAttribute('aria-labelledby')).toBe(one(cardButton, '[part="heading"]')!.id);
    expect(button.getAttribute('aria-describedby')).toBe(one(cardButton, '[part="description"]')!.id);

    cardButton.description = '';

    expect(one(cardButton, '[part="description"]')).toBeNull();
    expect(buttonOf(cardButton).hasAttribute('aria-describedby')).toBe(false);
  });

  it('shows the heading\'s initials in a frame without an icon, and the icon of its slot', async () => {
    const cardButton = mount('<plain-card-button heading="Audit log"></plain-card-button>');
    const icon = one(cardButton, '[part="icon"]')!;

    expect(icon.querySelector('slot')!.textContent).toBe('AL');
    expect(icon.hasAttribute('data-filled')).toBe(false);
    expect(icon.getAttribute('aria-hidden')).toBe('true');

    const filled = mount('<plain-card-button heading="Members"><svg slot="icon"></svg></plain-card-button>');

    expect(one(filled, '[part="icon"]')!.hasAttribute('data-filled')).toBe(true);

    filled.querySelector('svg')!.remove();
    await settle();

    expect(one(filled, '[part="icon"]')!.hasAttribute('data-filled')).toBe(false);
  });

  it('has room for the slot `end` only with content, which then describes it too', () => {
    const cardButton = mount('<plain-card-button heading="Invoices" description="This year\'s."></plain-card-button>');

    expect(one(cardButton, '.end')!.hidden).toBe(true);

    const filled = mount(
      '<plain-card-button heading="Invoices" description="This year\'s."><b slot="end">2 open</b></plain-card-button>',
    );

    expect(one(filled, '.end')!.hidden).toBe(false);
    expect(buttonOf(filled).getAttribute('aria-describedby')).toBe(
      `${one(filled, '[part="description"]')!.id} ${one(filled, '.end')!.id}`,
    );
  });

  it('with an `href`, a click fires `navigate`, and opens the page unless it was canceled', () => {
    const assign = vi.fn();

    vi.stubGlobal('location', { ...window.location, assign });

    const cardButton = mount('<plain-card-button heading="Members" href="/members"></plain-card-button>');
    const hrefs: string[] = [];

    cardButton.addEventListener('navigate', (event) => hrefs.push(event.detail.href));
    buttonOf(cardButton).click();

    expect(hrefs).toEqual(['/members']);
    expect(assign).toHaveBeenCalledWith('/members');

    cardButton.addEventListener('navigate', (event) => event.preventDefault());
    buttonOf(cardButton).click();

    expect(hrefs).toEqual(['/members', '/members']);
    expect(assign).toHaveBeenCalledTimes(1);

    vi.unstubAllGlobals();
  });

  it('without an `href`, a click is only a click', () => {
    const cardButton = mount('<plain-card-button heading="Empty board"></plain-card-button>');
    const navigate = vi.fn();
    const click = vi.fn();

    cardButton.addEventListener('navigate', navigate);
    cardButton.addEventListener('click', click);
    buttonOf(cardButton).click();

    expect(click).toHaveBeenCalledTimes(1);
    expect(navigate).not.toHaveBeenCalled();
  });

  it('disabled, takes no click, also not one on its slotted content', () => {
    const cardButton = mount(
      '<plain-card-button heading="Billing" href="/billing" disabled><b slot="end">1</b></plain-card-button>',
    );
    const click = vi.fn();
    const navigate = vi.fn();

    cardButton.addEventListener('click', click);
    cardButton.addEventListener('navigate', navigate);

    expect(buttonOf(cardButton).disabled).toBe(true);

    cardButton.querySelector('b')!.click();

    expect(click).not.toHaveBeenCalled();
    expect(navigate).not.toHaveBeenCalled();
  });
});

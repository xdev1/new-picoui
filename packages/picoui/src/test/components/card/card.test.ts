import { afterEach, describe, expect, it } from 'vitest';

import { CardElement } from '../../../main/index.js';

// Its internals, read back: what assistive tech gets (jsdom has no accessibility tree). Kept beside it: a class field
// would be set only after the constructor that attaches them.
const internalsOf = new WeakMap<HTMLElement, ElementInternals>();

class TestCardElement extends CardElement {
  override attachInternals(): ElementInternals {
    const internals = super.attachInternals();

    internalsOf.set(this, internals);

    return internals;
  }
}

customElements.define('plain-card', TestCardElement);

afterEach(() => {
  document.body.replaceChildren();
});

// Lets a `slotchange` and the render after it happen.
const settle = () => new Promise((resolve) => setTimeout(resolve));

function mount(html: string): CardElement {
  document.body.innerHTML = html;

  return document.body.firstElementChild as CardElement;
}

const partOf = (card: CardElement, part: string) => card.shadowRoot!.querySelector<HTMLElement>(`[part="${part}"]`);

describe('CardElement', () => {
  it('shows its content in a surface, without a header and a footer when they have nothing', async () => {
    const card = mount('<plain-card><p>Content</p></plain-card>');

    await settle();

    expect(partOf(card, 'card')).not.toBeNull();
    expect(partOf(card, 'body')!.querySelector('slot')!.assignedElements()[0]!.textContent).toBe('Content');
    expect(partOf(card, 'header')!.hidden).toBe(true);
    expect(partOf(card, 'footer')!.hidden).toBe(true);
    expect(partOf(card, 'heading')).toBeNull();
  });

  it('shows its heading in its header, and reflects it', () => {
    const card = mount('<plain-card heading="Next meetings"></plain-card>');

    expect(card.heading).toBe('Next meetings');
    expect(partOf(card, 'header')!.hidden).toBe(false);
    expect(partOf(card, 'heading')!.textContent).toBe('Next meetings');

    card.heading = 'Members';

    expect(card.getAttribute('heading')).toBe('Members');
    expect(partOf(card, 'heading')!.textContent).toBe('Members');

    card.heading = '';

    expect(partOf(card, 'header')!.hidden).toBe(true);
  });

  it('shows the header for its actions alone, and the footer with content', async () => {
    const card = mount('<plain-card><b slot="actions">6</b><i slot="footer">All meetings</i></plain-card>');

    await settle();

    expect(partOf(card, 'header')!.hidden).toBe(false);
    expect(partOf(card, 'heading')).toBeNull();
    expect(partOf(card, 'footer')!.hidden).toBe(false);

    card.querySelector('[slot="actions"]')!.remove();
    card.querySelector('[slot="footer"]')!.remove();
    await settle();

    expect(partOf(card, 'header')!.hidden).toBe(true);
    expect(partOf(card, 'footer')!.hidden).toBe(true);
  });

  it('is a group named by its heading; without one, nothing for assistive tech', () => {
    const card = mount('<plain-card heading="Next meetings"></plain-card>');
    const internals = internalsOf.get(card)!;

    expect(card.shadowRoot).not.toBeNull();
    expect([internals.role, internals.ariaLabel]).toEqual(['group', 'Next meetings']);

    card.heading = '';

    expect(card.shadowRoot).not.toBeNull();
    expect([internals.role, internals.ariaLabel]).toEqual([null, null]);
  });
});

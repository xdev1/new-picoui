import { afterEach, describe, expect, it } from 'vitest';

import { PageHeaderElement } from '../../../main/index.js';

customElements.define('plain-page-header', class extends PageHeaderElement {});

afterEach(() => {
  document.body.replaceChildren();
});

function mount(html: string): PageHeaderElement {
  document.body.innerHTML = html;

  return document.body.firstElementChild as PageHeaderElement;
}

const part = (header: PageHeaderElement, name: string) =>
  header.shadowRoot!.querySelector<HTMLElement>(`[part="${name}"]`);

describe('PageHeaderElement', () => {
  it('shows its heading (an h2) and its subheading, each only when given, and reflects them', () => {
    const header = mount('<plain-page-header heading="Supervisory Board" subheading="Acme AG"></plain-page-header>');

    expect(part(header, 'heading')?.localName).toBe('h2');
    expect(part(header, 'heading')?.textContent).toBe('Supervisory Board');
    expect(part(header, 'subheading')?.textContent).toBe('Acme AG');

    header.heading = 'Advisory Board';
    header.subheading = '';

    expect(header.getAttribute('heading')).toBe('Advisory Board');
    expect(part(header, 'heading')?.textContent).toBe('Advisory Board');
    expect(part(header, 'subheading')).toBeNull();
  });

  it('has neither without the attributes', () => {
    const header = mount('<plain-page-header></plain-page-header>');

    expect(header.heading).toBe('');
    expect(header.subheading).toBe('');
    expect(part(header, 'heading')).toBeNull();
    expect(part(header, 'subheading')).toBeNull();
  });

  it('has slots for the badges, after the heading, and the actions, at the end', () => {
    const header = mount('<plain-page-header heading="Board"></plain-page-header>');
    const badges = header.shadowRoot!.querySelector<HTMLSlotElement>('slot[name="badges"]')!;
    const actions = header.shadowRoot!.querySelector<HTMLSlotElement>('slot[name="actions"]')!;

    expect(badges.previousElementSibling).toBe(part(header, 'heading'));
    expect(actions.parentElement).toBe(part(header, 'header'));
    expect(part(header, 'header')?.lastElementChild).toBe(actions);
  });
});

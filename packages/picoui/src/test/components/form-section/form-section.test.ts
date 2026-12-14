import { afterEach, describe, expect, it } from 'vitest';

import { FormSectionElement } from '../../../main/index.js';

customElements.define('plain-form-section', class extends FormSectionElement {});

afterEach(() => {
  document.body.replaceChildren();
});

function mount(html: string): FormSectionElement {
  document.body.innerHTML = html;

  return document.body.firstElementChild as FormSectionElement;
}

const header = (section: FormSectionElement) => section.shadowRoot!.querySelector<HTMLElement>('[part="header"]')!;

describe('FormSectionElement', () => {
  it('shows its heading, and reflects it', () => {
    const section = mount('<plain-form-section heading="Address"></plain-form-section>');

    expect(section.heading).toBe('Address');
    expect(section.shadowRoot!.querySelector('[part="heading"]')!.textContent).toBe('Address');
    expect(header(section).hidden).toBe(false);

    section.heading = 'Home';

    expect(section.getAttribute('heading')).toBe('Home');
    expect(section.shadowRoot!.querySelector('[part="heading"]')!.textContent).toBe('Home');
  });

  it('has no header without a heading and without actions', () => {
    const section = mount('<plain-form-section></plain-form-section>');

    expect(section.heading).toBe('');
    expect(header(section).hidden).toBe(true);
  });

  it('has a header for its actions alone, and slots for them and its fields', () => {
    const section = mount('<plain-form-section><button slot="actions">Copy</button><input></plain-form-section>');

    expect(header(section).hidden).toBe(false);
    expect(section.shadowRoot!.querySelector('slot[name="actions"]')).not.toBeNull();
    expect(section.shadowRoot!.querySelector('slot:not([name])')).not.toBeNull();
  });
});

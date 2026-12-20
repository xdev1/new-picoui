import { afterEach, describe, expect, it, vi } from 'vitest';

import { EmailFieldElement, PasswordFieldElement, SwitchElement, TextareaFieldElement } from '../../main/index.js';

customElements.define('browser-textarea-field', class extends TextareaFieldElement {});
customElements.define('browser-password-field', class extends PasswordFieldElement {});
customElements.define('browser-switch', class extends SwitchElement {});
customElements.define('browser-email-field', class extends EmailFieldElement {});

afterEach(() => {
  document.body.replaceChildren();
});

describe('the textarea, the password field and the switch in a form', () => {
  it('submit their values; Enter in the textarea is a new line, in the password field a submit', () => {
    document.body.innerHTML = `
      <form>
        <browser-textarea-field name="note" value="a"></browser-textarea-field>
        <browser-password-field name="password" value="secret"></browser-password-field>
        <browser-switch name="news" checked></browser-switch>
      </form>
    `;

    const form = document.querySelector('form')!;
    const submits = vi.fn((event: Event) => event.preventDefault());
    const enter = (field: Element) =>
      field.shadowRoot!.querySelector('.input')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));

    form.addEventListener('submit', submits);

    expect([...new FormData(form)]).toEqual([['note', 'a'], ['password', 'secret'], ['news', 'on']]);

    enter(form.querySelector('browser-textarea-field')!);
    expect(submits).not.toHaveBeenCalled();

    enter(form.querySelector('browser-password-field')!);
    expect(submits).toHaveBeenCalledTimes(1);
  });

  it('grows the textarea with its lines, up to maxRows, then scrolls', () => {
    document.body.innerHTML =
      '<browser-textarea-field rows="2" max-rows="4" style="width: 300px"></browser-textarea-field>';

    const field = document.querySelector<TextareaFieldElement>('browser-textarea-field')!;
    // Through the shadow root each time: reading it runs a pending render.
    const textarea = () => field.shadowRoot!.querySelector('textarea')!;
    const two = textarea().offsetHeight;

    field.value = 'one\ntwo\nthree';
    const three = textarea().offsetHeight;

    field.value = 'one\ntwo\nthree\nfour\nfive\nsix';
    const most = textarea().offsetHeight;

    expect(three).toBeGreaterThan(two);
    expect(most).toBeGreaterThan(three);
    expect(textarea().scrollHeight).toBeGreaterThan(textarea().clientHeight);

    field.value = 'one\ntwo\nthree\nfour\nfive\nsix\nseven\neight';
    expect(textarea().offsetHeight).toBe(most);

    field.value = '';
    expect(textarea().offsetHeight).toBe(two);

    field.maxRows = Infinity;
    field.value = 'one\ntwo\nthree\nfour\nfive\nsix';
    expect(textarea().offsetHeight).toBeGreaterThan(most);
  });

  it('stops a submit with an email field that holds no address (typeMismatch)', () => {
    document.body.innerHTML = '<form><browser-email-field name="email" value="jane"></browser-email-field></form>';

    const form = document.querySelector('form')!;
    const field = form.querySelector<EmailFieldElement>('browser-email-field')!;

    expect(field.validity.typeMismatch).toBe(true);
    expect(form.checkValidity()).toBe(false);

    field.value = 'jane@example.com';
    expect(form.checkValidity()).toBe(true);
    expect([...new FormData(form)]).toEqual([['email', 'jane@example.com']]);
  });
});

describe('a field\'s width', () => {
  it('fills its container; a switch\'s label is only as wide as its text', () => {
    document.body.innerHTML = `
      <div style="width: 400px">
        <browser-email-field label="Email"></browser-email-field>
        <browser-textarea-field label="Note"></browser-textarea-field>
        <browser-switch label="News"></browser-switch>
      </div>
    `;

    const width = (element: Element) => element.getBoundingClientRect().width;
    const email = document.querySelector('browser-email-field')!;
    const toggle = document.querySelector('browser-switch')!;

    expect(width(email)).toBe(400);
    expect(width(email.shadowRoot!.querySelector('.input')!)).toBe(400);
    expect(width(document.querySelector('browser-textarea-field')!)).toBe(400);
    expect(width(toggle)).toBe(400);
    expect(width(toggle.shadowRoot!.querySelector('.option')!)).toBeLessThan(200);
  });
});

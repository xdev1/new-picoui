import { afterEach, describe, expect, it } from 'vitest';

import { ButtonElement, TextFieldElement } from '../../../main/index.js';

customElements.define('browser-button', class extends ButtonElement {});
customElements.define('browser-height-text-field', class extends TextFieldElement {});

afterEach(() => {
  document.body.replaceChildren();
});

// The form's submit or reset comes in a task after the click.
const nextTask = () => new Promise((resolve) => setTimeout(resolve));

function mountForm(html: string): HTMLFormElement {
  document.body.innerHTML = `<form><input name="city" value="Berlin">${html}</form>`;

  return document.querySelector('form')!;
}

describe('ButtonElement in a form', () => {
  it('submits its form by default, and resets it with `type="reset"`', async () => {
    const form = mountForm('<browser-button>Save</browser-button><browser-button type="reset">Reset</browser-button>');
    const [submit, reset] = form.querySelectorAll<ButtonElement>('browser-button');
    let submits = 0;

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      submits++;
    });

    expect(submit!.form).toBe(form);

    submit!.click();
    await nextTask();
    expect(submits).toBe(1);

    form.querySelector('input')!.value = 'Paris';
    reset!.click();
    await nextTask();
    expect(form.querySelector('input')!.value).toBe('Berlin');
  });

  it('does nothing in its form for a canceled click, nor as `type="button"`', async () => {
    const form = mountForm('<browser-button>Save</browser-button><browser-button type="button">Other</browser-button>');
    const [submit, other] = form.querySelectorAll<ButtonElement>('browser-button');
    let submits = 0;

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      submits++;
    });

    // Canceled on the way up (like React's handler on its root).
    document.body.addEventListener('click', (event) => event.preventDefault(), { once: true });
    submit!.click();
    other!.click();
    await nextTask();

    expect(submits).toBe(0);
  });

  it('is disabled by a disabled fieldset', async () => {
    document.body.innerHTML = '<form><fieldset disabled><browser-button>Save</browser-button></fieldset></form>';

    const form = document.querySelector('form')!;
    const button = form.querySelector<ButtonElement>('browser-button')!;
    let submits = 0;

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      submits++;
    });

    button.click();
    await nextTask();

    expect(button.shadowRoot!.querySelector('button')!.disabled).toBe(true);
    expect(submits).toBe(0);
  });

  it('submits a form whose text field is valid only', async () => {
    customElements.define('browser-button-text-field', class extends TextFieldElement {});
    document.body.innerHTML =
      '<form><browser-button-text-field name="name" required></browser-button-text-field><browser-button>Save</browser-button></form>';

    const form = document.querySelector('form')!;
    const field = form.querySelector<TextFieldElement>('browser-button-text-field')!;
    let submits = 0;

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      submits++;
    });

    form.querySelector<ButtonElement>('browser-button')!.click();
    await nextTask();
    expect(submits).toBe(0);

    field.value = 'Jane';
    form.querySelector<ButtonElement>('browser-button')!.click();
    await nextTask();
    expect(submits).toBe(1);
  });
});

const boxOf = (element: Element, part: string) => element.shadowRoot!.querySelector(part)!.getBoundingClientRect();

describe('the height of a button', () => {
  it('is that of a field, also with only an icon, which adds no width', () => {
    document.body.innerHTML = `
      <browser-height-text-field></browser-height-text-field>
      <browser-button>Save</browser-button>
      <browser-button><svg width="16" height="16"></svg></browser-button>`;

    const height = boxOf(document.querySelector('browser-height-text-field')!, '.frame').height;
    const [text, icon] = [...document.querySelectorAll('browser-button')].map((each) => boxOf(each, '.button'));

    expect(text!.height).toBeCloseTo(height, 1);
    expect(icon!.height).toBeCloseTo(height, 1);
    // The icon, the padding of 1em on each side, the border.
    expect(icon!.width).toBeCloseTo(16 + 2 * 14 + 2, 1);
  });
});

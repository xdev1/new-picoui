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

  it('has its name and value in the form\'s data only while it submits the form', async () => {
    const form = mountForm(`
      <browser-button name="action" value="save">Save</browser-button>
      <browser-button name="action" value="close">Save and close</browser-button>`);
    const [, close] = form.querySelectorAll<ButtonElement>('browser-button');
    const submitted: (string | null)[][] = [];

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      submitted.push(new FormData(form).getAll('action').map(String));
    });

    expect(new FormData(form).has('action')).toBe(false);

    close!.click();
    await nextTask();

    expect(submitted).toEqual([['close']]);
    expect(new FormData(form).has('action')).toBe(false);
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

  it('is clicked by Enter in a field when it is the form\'s first submit button, with its value', async () => {
    document.body.innerHTML = `
      <form>
        <browser-height-text-field name="title" value="Minutes"></browser-height-text-field>
        <browser-button type="button">Count</browser-button>
        <browser-button name="action" value="save">Save</browser-button>
        <browser-button name="action" value="close">Save and close</browser-button>
      </form>`;

    const form = document.querySelector('form')!;
    const [, save] = form.querySelectorAll<ButtonElement>('browser-button');
    const input = form.querySelector('browser-height-text-field')!.shadowRoot!.querySelector('input')!;
    const submitted: string[][] = [];
    const enter = () => input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    let clicks = 0;

    save!.addEventListener('click', () => clicks++);
    form.addEventListener('submit', (event) => {
      event.preventDefault();
      submitted.push(new FormData(form).getAll('action').map(String));
    });

    enter();
    await nextTask();
    expect(clicks).toBe(1);
    expect(submitted).toEqual([['save']]);

    // A disabled default button: Enter submits nothing, like a `<button>`'s.
    save!.disabled = true;
    enter();
    await nextTask();
    expect(submitted).toHaveLength(1);
  });

  it('is not needed for Enter in a field: a form without a submit button is submitted by itself', async () => {
    document.body.innerHTML = '<form><browser-height-text-field name="title"></browser-height-text-field></form>';

    const form = document.querySelector('form')!;
    const input = form.querySelector('browser-height-text-field')!.shadowRoot!.querySelector('input')!;
    let submits = 0;

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      submits++;
    });

    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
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

describe('a danger button', () => {
  it('is as loud as its variant: outlined, filled, or only its text', () => {
    document.body.innerHTML = `
      <browser-button danger>Delete</browser-button>
      <browser-button variant="secondary" danger>Delete</browser-button>
      <browser-button variant="primary" danger>Delete</browser-button>
      <browser-button variant="subtle" danger>Delete</browser-button>
      <browser-button variant="link" danger>Delete</browser-button>`;

    const [plain, secondary, primary, subtle, link] = [...document.querySelectorAll('browser-button')]
      .map((each) => getComputedStyle(each.shadowRoot!.querySelector('button')!));
    const danger = plain!.color;
    const none = 'rgba(0, 0, 0, 0)';

    expect(plain!.borderColor).toBe(danger);
    expect(plain!.backgroundColor).not.toBe(danger);
    expect([secondary!.color, secondary!.borderColor]).toEqual([danger, danger]);
    expect([primary!.backgroundColor, primary!.borderColor]).toEqual([danger, danger]);
    expect(primary!.color).not.toBe(danger);
    expect([subtle!.color, subtle!.borderColor, subtle!.backgroundColor]).toEqual([danger, none, none]);
    expect([link!.color, link!.borderColor, link!.backgroundColor]).toEqual([danger, none, none]);
  });
});

describe('the focus ring of a button', () => {
  it('is all inside the button, a filled one\'s in the color of its text: no scroll area cuts it', () => {
    document.body.innerHTML = `
      <browser-button>Save</browser-button>
      <browser-button variant="primary">Save</browser-button>
      <browser-button variant="primary" danger>Delete</browser-button>`;

    const ringOf = (host: Element) => {
      const button = host.shadowRoot!.querySelector('button')!;

      button.focus();

      const { outlineWidth, outlineOffset, outlineColor, color } = getComputedStyle(button);

      return { inside: parseFloat(outlineWidth) + parseFloat(outlineOffset) <= 0, outlineColor, color };
    };

    const [plain, primary, danger] = [...document.querySelectorAll('browser-button')].map(ringOf);

    expect(plain!.inside).toBe(true);
    expect([primary!.inside, primary!.outlineColor]).toEqual([true, primary!.color]);
    expect([danger!.inside, danger!.outlineColor]).toEqual([true, danger!.color]);
  });
});

describe('the focus ring of a link button', () => {
  it('has the other buttons\' corners, at a gap to its text', () => {
    document.body.innerHTML = `
      <browser-button>Save</browser-button>
      <browser-button variant="link">Later</browser-button>`;

    const [plain, link] = [...document.querySelectorAll('browser-button')]
      .map((each) => each.shadowRoot!.querySelector('button')!);

    link!.focus();
    expect(link!.matches(':focus-visible')).toBe(true);
    expect(getComputedStyle(link!).borderRadius).toBe(getComputedStyle(plain!).borderRadius);
    expect(getComputedStyle(link!).outlineOffset).toBe('2px');

    // More room beside the text, which the button does not take from what is around it.
    const host = link!.getRootNode() as ShadowRoot;

    expect(host.host.getBoundingClientRect().left - link!.getBoundingClientRect().left).toBeCloseTo(3.5, 1);
  });
});

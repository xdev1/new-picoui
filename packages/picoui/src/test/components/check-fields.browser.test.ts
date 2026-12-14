import { afterEach, describe, expect, it } from 'vitest';

import { CheckboxElement, CheckboxGroupElement, RadioGroupElement } from '../../main/index.js';

customElements.define('browser-checkbox', class extends CheckboxElement {});
customElements.define('browser-checkbox-group', class extends CheckboxGroupElement {});
customElements.define('browser-radio-group', class extends RadioGroupElement {});

afterEach(() => {
  document.body.replaceChildren();
});

describe('the check fields in a form', () => {
  it('submit their values, stop a submit when required, and reset', () => {
    document.body.innerHTML = `
      <form>
        <browser-checkbox name="terms" required></browser-checkbox>
        <browser-checkbox-group name="fruit"></browser-checkbox-group>
        <browser-radio-group name="size" required></browser-radio-group>
      </form>
    `;

    const form = document.querySelector('form')!;
    const terms = form.querySelector<CheckboxElement>('browser-checkbox')!;
    const fruit = form.querySelector<CheckboxGroupElement>('browser-checkbox-group')!;
    const size = form.querySelector<RadioGroupElement>('browser-radio-group')!;
    const options = [{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }];
    let submits = 0;

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      submits++;
    });

    fruit.options = options;
    size.options = options;
    fruit.values = ['a', 'b'];

    form.requestSubmit();
    expect(submits).toBe(0);
    expect(document.activeElement).toBe(terms);

    terms.checked = true;
    size.shadowRoot!.querySelectorAll('input')[1]!.click();
    form.requestSubmit();
    expect(submits).toBe(1);

    const data = new FormData(form);

    expect(data.get('terms')).toBe('on');
    expect(data.getAll('fruit')).toEqual(['a', 'b']);
    expect(data.get('size')).toBe('b');

    form.reset();
    expect(size.value).toBe('');
    expect(terms.checked).toBe(false);
  });
});

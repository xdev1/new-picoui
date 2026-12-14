import { describe, expect, it } from 'vitest';

import { ComboFieldElement, FieldOptionElement, SelectFieldElement } from '../../../main/index.js';

customElements.define('option-select-field', class extends SelectFieldElement {});
customElements.define('option-combo-field', class extends ComboFieldElement {});
customElements.define('some-option', class extends FieldOptionElement {});

const MARKUP = `
  <some-option value="de">German</some-option>
  <some-option value="en" description="The default"> English </some-option>
  <some-option value="fr" disabled>French</some-option>
  <some-option>Italian</some-option>
`;

function mount<E extends HTMLElement>(html: string): E {
  document.body.innerHTML = html;

  return document.body.firstElementChild as E;
}

const inputOf = (field: HTMLElement) => field.shadowRoot!.querySelector<HTMLInputElement>('[part="input"]')!;

describe('FieldOptionElement', () => {
  it('gives a select field its options: the text the label, without `value` also the value', () => {
    const field = mount<SelectFieldElement>(
      `<option-select-field label="Language" value="en">${MARKUP}</option-select-field>`,
    );

    expect(field.options).toEqual([
      { value: 'de', label: 'German' },
      { value: 'en', label: 'English', description: 'The default' },
      { value: 'fr', label: 'French', disabled: true },
      { value: 'Italian', label: 'Italian' },
    ]);
    expect(inputOf(field).value).toBe('English');
    expect([...field.children].every((option) => (option as HTMLElement).hidden)).toBe(true);
  });

  it('gives a combo field its options', () => {
    const field = mount<ComboFieldElement>(`<option-combo-field value="de">${MARKUP}</option-combo-field>`);

    expect(field.options).toHaveLength(4);
    expect(inputOf(field).value).toBe('German');
  });

  it('tells its field when it comes, goes or changes', async () => {
    const field = mount<SelectFieldElement>(`<option-select-field value="pt">${MARKUP}</option-select-field>`);
    const option = document.createElement('some-option') as FieldOptionElement;

    expect(inputOf(field).value).toBe('pt');

    option.value = 'pt';
    option.label = 'Portuguese';
    field.append(option);
    expect(inputOf(field).value).toBe('Portuguese');

    option.disabled = true;
    option.description = 'Soon';
    expect(field.options.at(-1)).toEqual({ value: 'pt', label: 'Portuguese', description: 'Soon', disabled: true });

    // Its text is its label: the observer reports it after the current task.
    option.textContent = 'Português';
    await Promise.resolve();
    expect(inputOf(field).value).toBe('Português');

    option.remove();
    expect(field.options).toHaveLength(4);
    expect(inputOf(field).value).toBe('pt');
  });

  it('counts only while the property `options` was never set', () => {
    const field = mount<SelectFieldElement>(`<option-select-field value="en">${MARKUP}</option-select-field>`);

    field.options = [{ value: 'en', label: 'Englisch' }];
    expect(inputOf(field).value).toBe('Englisch');

    field.append(document.createElement('some-option'));
    expect(field.options).toEqual([{ value: 'en', label: 'Englisch' }]);
  });

  it('is found by its class: also one that is defined after its field', () => {
    const field = mount<SelectFieldElement>(
      '<option-select-field value="a"><late-option value="a">Alpha</late-option></option-select-field>',
    );

    expect(field.options).toEqual([]);

    customElements.define('late-option', class extends FieldOptionElement {});
    expect(field.options).toEqual([{ value: 'a', label: 'Alpha' }]);
    expect(inputOf(field).value).toBe('Alpha');
  });
});

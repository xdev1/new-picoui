import { describe, expect, it } from 'vitest';

import { CheckboxElement, FormLayoutElement, TextFieldElement } from '../../../main/index.js';

customElements.define('plain-form-layout', class extends FormLayoutElement {});
customElements.define('layout-text-field', class extends TextFieldElement {});
customElements.define('layout-checkbox', class extends CheckboxElement {});

// jsdom has no custom states: the fields' placement is read from their internal state through their stylesheet in the
// browser; here only the properties and what reaches the fields.
function mount(html: string): FormLayoutElement {
  document.body.innerHTML = html;

  return document.body.firstElementChild as FormLayoutElement;
}

describe('FormLayoutElement', () => {
  it('has the labels above by default', () => {
    const layout = mount('<plain-form-layout></plain-form-layout>');

    expect(layout.labels).toBe('above');
  });

  it('reflects labels, and reads an invalid attribute as the default', () => {
    const layout = mount('<plain-form-layout labels="left"></plain-form-layout>');

    expect(layout.labels).toBe('above');

    layout.labels = 'aside-start';

    expect(layout.getAttribute('labels')).toBe('aside-start');
    expect(() => {
      layout.labels = 'left' as 'aside';
    }).toThrow(RangeError);
  });

  it('keeps its fields as children, in a slot', () => {
    const layout = mount(
      '<plain-form-layout labels="aside"><layout-text-field label="Name"></layout-text-field><layout-checkbox label="News"></layout-checkbox></plain-form-layout>',
    );

    expect(layout.shadowRoot!.querySelector('slot')).not.toBeNull();
    expect(layout.children).toHaveLength(2);
  });
});

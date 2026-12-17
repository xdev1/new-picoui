import { describe, expect, it } from 'vitest';

import { CheckboxElement, NumberFieldElement, SelectFieldElement } from '../../main/index.js';
import { createPropSync } from '../../main/wrappers/prop-sync.js';

customElements.define('test-sync-number', NumberFieldElement);
customElements.define('test-sync-select', SelectFieldElement);
customElements.define('test-sync-checkbox', CheckboxElement);

describe('createPropSync', () => {
  it('sets the declared props, and their defaults when they are not given any more', () => {
    const field = new NumberFieldElement();
    const sync = createPropSync(NumberFieldElement, { onlyGiven: ['value'] });

    sync(field, { label: 'Age', min: 1, step: 2, unknown: 'x' });
    expect([field.label, field.min, field.step]).toEqual(['Age', 1, 2]);
    expect('unknown' in field).toBe(false);

    sync(field, { label: undefined });
    expect([field.label, field.min, field.step]).toEqual(['', -Infinity, null]);
  });

  it('sets a value only when given, also `null`', () => {
    const field = new NumberFieldElement();
    const sync = createPropSync(NumberFieldElement, { onlyGiven: ['value'] });

    field.value = 5;
    sync(field, {});
    expect(field.value).toBe(5);

    sync(field, { value: null });
    expect(field.value).toBeNull();
  });

  it('compares a list of values by its entries, and the options by the list', () => {
    const field = new SelectFieldElement();
    const sync = createPropSync(SelectFieldElement, { defaults: { options: [] }, onlyGiven: ['values'] });

    sync(field, { options: [{ value: 'a', label: 'A' }], values: ['a'] });

    const values = field.values;

    sync(field, { options: [{ value: 'a', label: 'A', disabled: true }], values: ['a'] });
    expect(field.values).toBe(values);
    expect(field.options[0]!.disabled).toBe(true);
  });

  it('leaves alone what is only set when given', () => {
    const box = new CheckboxElement();
    const sync = createPropSync(CheckboxElement, { onlyGiven: ['indeterminate', 'checked'] });

    box.indeterminate = true;
    sync(box, { label: 'All' });
    expect(box.indeterminate).toBe(true);
  });
});

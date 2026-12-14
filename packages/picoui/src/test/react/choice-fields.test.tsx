import { act, render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import type { AutocompleteFieldElement, FieldOption, SelectFieldElement } from '../../main/index.js';
import { AutocompleteField, SelectField } from '../../main/react/index.js';

const LANGUAGES: readonly FieldOption[] = [
  { value: 'de', label: 'German' },
  { value: 'en', label: 'English' },
];

describe('the choice field components', () => {
  it('set the options before the values, and report the user\'s changes', () => {
    const onChange = vi.fn();
    const { container, rerender } = render(
      <SelectField label="Language" options={LANGUAGES} value="en" onChange={onChange} />,
    );
    const field = container.firstElementChild as SelectFieldElement;

    expect(field.localName).toMatch(/^internal-select-field-\d+$/);
    expect(field.label).toBe('Language');
    expect(field.selectedOptions).toEqual([LANGUAGES[1]]);

    act(() => {
      field.dispatchEvent(new Event('change'));
    });
    expect(onChange).toHaveBeenCalledWith(['en']);

    rerender(<SelectField options={LANGUAGES} values={['de', 'en']} multiple onChange={onChange} />);
    expect(field.multiple).toBe(true);
    expect(field.values).toEqual(['de', 'en']);
    expect(field.label).toBe('');
  });

  it('give the autocomplete its loader and its values with their labels', () => {
    const load = () => Promise.resolve(LANGUAGES);
    const { container } = render(
      <AutocompleteField load={load} minQueryLength={2} selectedOptions={[{ value: 'u1', label: 'Jane Doe' }]} />,
    );
    const field = container.firstElementChild as AutocompleteFieldElement;

    expect(field.load).toBe(load);
    expect(field.minQueryLength).toBe(2);
    expect(field.values).toEqual(['u1']);
    expect(field.selectedOptions[0]!.label).toBe('Jane Doe');
  });
});

describe('maxChips', () => {
  it('sets the element\'s maxChips, all of them when the prop goes', () => {
    const { container, rerender } = render(<SelectField options={LANGUAGES} multiple maxChips={0} />);
    const field = container.firstElementChild as SelectFieldElement;

    expect(field.maxChips).toBe(0);

    rerender(<SelectField options={LANGUAGES} multiple />);
    expect(field.maxChips).toBe(Infinity);
  });
});

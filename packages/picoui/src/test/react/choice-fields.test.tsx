import { act, render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import type { AutocompleteFieldElement, FieldOption, SelectFieldElement } from '../../main/index.js';
import { AutocompleteField, ComboField, Option, SelectField } from '../../main/react/index.js';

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

  it('take their options as children too, follow them, and `options` replaces them', () => {
    const view = (german: string, more: boolean) => (
      <SelectField label="Language" value="en">
        <Option value="de" description="Deutsch">{german}</Option>
        <Option value="en">English</Option>
        {more ? <Option disabled>French</Option> : null}
      </SelectField>
    );
    const { container, rerender } = render(view('German', false));
    const field = container.firstElementChild as SelectFieldElement;

    expect(field.firstElementChild!.localName).toMatch(/^internal-option-\d+$/);
    expect(field.options).toEqual([
      { value: 'de', label: 'German', description: 'Deutsch' },
      { value: 'en', label: 'English' },
    ]);
    expect(field.selectedOptions).toEqual([{ value: 'en', label: 'English' }]);

    rerender(view('Deutsch', true));
    expect(field.options.map(({ value, label, disabled }) => [value, label, disabled === true])).toEqual([
      ['de', 'Deutsch', false],
      ['en', 'English', false],
      ['French', 'French', true],
    ]);

    rerender(
      <SelectField label="Language" options={LANGUAGES}>
        <Option>Spanish</Option>
      </SelectField>,
    );
    expect(field.options).toEqual(LANGUAGES);
  });

  it('a combo field takes options as children', () => {
    const { container } = render(
      <ComboField label="Language">
        <Option value="de">German</Option>
      </ComboField>,
    );
    const field = container.firstElementChild as SelectFieldElement;

    expect(field.options).toEqual([{ value: 'de', label: 'German' }]);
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

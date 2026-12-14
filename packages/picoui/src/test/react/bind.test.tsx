import { act, render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import type {
  CheckboxElement,
  CheckboxGroupElement,
  NumberFieldElement,
  SelectFieldElement,
  TextFieldElement,
} from '../../main/index.js';
import type { FieldBinding } from '../../main/react/index.js';
import { Checkbox, CheckboxGroup, NumberField, SelectField, TextField } from '../../main/react/index.js';

const OPTIONS = [{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }];

const binding = <V,>(value: V, more: Partial<FieldBinding<V>> = {}): FieldBinding<V> => ({
  value,
  onChange: vi.fn(),
  onBlur: vi.fn(),
  ...more,
});

describe('bind', () => {
  it('gives a text field its value, name, label, required, limits, error; reports changes and the blur to it', () => {
    const bind = binding('Jane', {
      name: 'name',
      label: 'Name',
      required: true,
      maxLength: 20,
      error: 'Taken already.',
    });
    const { container } = render(<TextField bind={bind} />);
    const field = container.firstElementChild as TextFieldElement;
    const input = field.shadowRoot!.querySelector('input')!;

    expect(field.value).toBe('Jane');
    expect(field.name).toBe('name');
    expect(field.label).toBe('Name');
    expect(field.required).toBe(true);
    expect(field.maxLength).toBe(20);
    expect(field.error).toBe('Taken already.');

    act(() => {
      input.value = 'Joe';
      input.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
      input.dispatchEvent(new FocusEvent('focusout', { bubbles: true, composed: true }));
    });

    expect(bind.onChange).toHaveBeenCalledWith('Joe');
    expect(bind.onBlur).toHaveBeenCalledOnce();
  });

  it('lets a prop given explicitly win, and calls the binding\'s onChange before the prop\'s', () => {
    const calls: string[] = [];
    const bind = binding('Jane', { name: 'name', onChange: () => calls.push('binding') });
    const { container } = render(<TextField bind={bind} name="other" onChange={() => calls.push('prop')} />);
    const field = container.firstElementChild as TextFieldElement;
    const input = field.shadowRoot!.querySelector('input')!;

    expect(field.name).toBe('other');

    act(() => {
      input.value = 'Joe';
      input.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    });

    expect(calls).toEqual(['binding', 'prop']);
  });

  it('gives a number field its value and limits', () => {
    const bind = binding<number | null>(5, { min: 1, max: 9 });
    const { container } = render(<NumberField bind={bind} />);
    const field = container.firstElementChild as NumberFieldElement;

    expect(field.value).toBe(5);
    expect(field.min).toBe(1);
    expect(field.max).toBe(9);
  });

  it('binds a select field to one value or, with multiple, to several', () => {
    const single = binding('b');
    const { container, unmount } = render(<SelectField options={OPTIONS} bind={single} />);
    const field = container.firstElementChild as SelectFieldElement;

    expect(field.value).toBe('b');

    act(() => {
      field.values = ['a'];
      field.dispatchEvent(new Event('change'));
    });

    expect(single.onChange).toHaveBeenCalledWith('a');
    unmount();

    const several = binding<readonly string[]>(['a', 'b']);
    const second = render(<SelectField options={OPTIONS} multiple bind={several} />);
    const multiple = second.container.firstElementChild as SelectFieldElement;

    expect(multiple.values).toEqual(['a', 'b']);

    act(() => {
      multiple.values = ['b'];
      multiple.dispatchEvent(new Event('change'));
    });

    expect(several.onChange).toHaveBeenCalledWith(['b']);
  });

  it('refuses a multiple that does not match the binding\'s value', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});

    const one = binding('b');
    const several = binding<readonly string[]>(['a']);

    // @ts-expect-error: `multiple` with a binding of one value
    expect(() => render(<SelectField options={OPTIONS} bind={one} multiple />)).toThrow(/must match the binding/);
    // @ts-expect-error: no `multiple` with a binding of several values
    expect(() => render(<SelectField options={OPTIONS} bind={several} />)).toThrow(/must match the binding/);

    vi.restoreAllMocks();
  });

  it('binds a checkbox to checked and a checkbox group to its values', () => {
    const checked = binding(true, { error: 'Please agree.' });
    const values = binding<readonly string[]>(['b']);
    const { container } = render(
      <>
        <Checkbox bind={checked} />
        <CheckboxGroup options={OPTIONS} bind={values} />
      </>,
    );
    const box = container.children[0] as CheckboxElement;
    const group = container.children[1] as CheckboxGroupElement;

    expect(box.checked).toBe(true);
    expect(box.error).toBe('Please agree.');
    expect(group.values).toEqual(['b']);

    act(() => {
      box.checked = false;
      box.dispatchEvent(new Event('change'));
      group.values = ['a', 'b'];
      group.dispatchEvent(new Event('change'));
    });

    expect(checked.onChange).toHaveBeenCalledWith(false);
    expect(values.onChange).toHaveBeenCalledWith(['a', 'b']);
  });
});

import { act, render } from '@testing-library/react';
import { Profiler, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { CheckboxElement, RadioGroupElement, TextFieldElement } from '../../main/index.js';
import { Checkbox, RadioGroup, TextField } from '../../main/react/index.js';

// A controlled field shows its prop, like React's `<input value>`, whatever the user did.

const OPTIONS = [{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }];

function elementIn<E extends HTMLElement>(container: HTMLElement, type: new() => E): E {
  return [...container.querySelectorAll('*')].find((each) => each instanceof type) as E;
}

// The user types: the input's text and its `input` event. Gives the input as the field shows it then (reading the
// shadow root runs the field's pending render).
function type(field: TextFieldElement, text: string): HTMLInputElement {
  const input = field.shadowRoot!.querySelector('input')!;

  act(() => {
    input.value = text;
    input.dispatchEvent(new InputEvent('input', { bubbles: true, composed: true }));
  });

  return field.shadowRoot!.querySelector('input')!;
}

describe('a controlled field', () => {
  it('keeps its value where onChange does not take the typed one', () => {
    const onChange = vi.fn();
    const { container } = render(<TextField value="abc" onChange={onChange} />);
    const field = elementIn(container, TextFieldElement);
    const input = type(field, 'abcd');

    expect(onChange).toHaveBeenCalledWith('abcd');
    expect(field.value).toBe('abc');
    expect(input.value).toBe('abc');
  });

  it('shows what onChange made of the typed value', () => {
    function Digits() {
      const [value, setValue] = useState('12');

      return <TextField value={value} onChange={(next) => setValue(next.replace(/\D/g, ''))} />;
    }

    const { container } = render(<Digits />);
    const field = elementIn(container, TextFieldElement);

    expect(type(field, '12x').value).toBe('12');
    expect(type(field, '123').value).toBe('123');
    expect(field.value).toBe('123');
  });

  it('keeps a checkbox as its prop says', () => {
    const { container } = render(<Checkbox label="News" checked={false} onChange={() => {}} />);
    const box = elementIn(container, CheckboxElement);
    const input = box.shadowRoot!.querySelector('input')!;

    act(() => input.click());

    expect(box.checked).toBe(false);
    expect(box.shadowRoot!.querySelector('input')!.checked).toBe(false);
  });

  it('keeps a radio group at its prop', () => {
    const { container } = render(<RadioGroup label="Kind" options={OPTIONS} value="a" onChange={() => {}} />);
    const group = elementIn(container, RadioGroupElement);
    const inputsOf = () => [...group.shadowRoot!.querySelectorAll('input')];

    act(() => inputsOf()[1]!.click());

    expect(group.value).toBe('a');
    expect(inputsOf().map((input) => input.checked)).toEqual([true, false]);
  });

  it('renders once per change where onChange sets a state', () => {
    const onRender = vi.fn();

    function Form() {
      const [value, setValue] = useState('');

      return (
        <Profiler id="form" onRender={onRender}>
          <TextField value={value} onChange={setValue} />
        </Profiler>
      );
    }

    const { container } = render(<Form />);
    const field = elementIn(container, TextFieldElement);

    onRender.mockClear();
    type(field, 'a');

    expect(onRender).toHaveBeenCalledOnce();
    expect(field.value).toBe('a');
  });
});

describe('a field without a value prop', () => {
  it('keeps what the user typed, and does not render again', () => {
    const onRender = vi.fn();
    const { container } = render(
      <Profiler id="field" onRender={onRender}>
        <TextField defaultValue="abc" onChange={() => {}} />
      </Profiler>,
    );
    const field = elementIn(container, TextFieldElement);

    onRender.mockClear();

    expect(type(field, 'abcd').value).toBe('abcd');
    expect(field.value).toBe('abcd');
    expect(onRender).not.toHaveBeenCalled();
  });
});

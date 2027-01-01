import { act, render } from '@testing-library/react';
import { createRef, useEffect, useLayoutEffect, useRef } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { TextFieldElement } from '../../main/index.js';
import type { I18nAdapter } from '../../main/react/index.js';
import { AppRoot, TextField } from '../../main/react/index.js';
import { createTheme } from '../../main/themes/index.js';

const adapterOf = (locale: string): I18nAdapter => ({ currentLocale: () => locale, translate: () => null });

// The field, also inside the provider's element.
const fieldIn = (container: HTMLElement) =>
  [...container.querySelectorAll('*')].find((each) => each instanceof TextFieldElement) as TextFieldElement;

const inputOf = (field: TextFieldElement) => field.shadowRoot!.querySelector('input')!;

describe('TextField', () => {
  it('registers one element class, and follows a change of the provider in place', () => {
    const english = adapterOf('en-US');
    const german = adapterOf('de-DE');

    const first = render(
      <AppRoot i18n={english}>
        <TextField />
      </AppRoot>,
    );
    const second = render(<TextField />);
    const field = fieldIn(first.container);

    expect(field.localName).toMatch(/^internal-text-field-\d+$/);
    expect(fieldIn(second.container).localName).toBe(field.localName);
    expect(field).toBeInstanceOf(TextFieldElement);

    const sheet = field.shadowRoot!.adoptedStyleSheets[0];

    first.rerender(
      <AppRoot i18n={german} theme={createTheme({ borderRadius: '7px' })}>
        <TextField />
      </AppRoot>,
    );

    expect(fieldIn(first.container)).toBe(field);
    expect(field.shadowRoot!.adoptedStyleSheets[0]).not.toBe(sheet);
  });

  it('takes from an outer provider what an inner one leaves out', () => {
    const german = adapterOf('de-DE');
    const theme = createTheme({ borderRadius: '7px' });

    const nested = render(
      <AppRoot i18n={german}>
        <AppRoot theme={theme}>
          <TextField />
        </AppRoot>
      </AppRoot>,
    );

    const both = render(
      <AppRoot i18n={german} theme={theme}>
        <TextField />
      </AppRoot>,
    );

    const sheetIn = (container: HTMLElement) => fieldIn(container).shadowRoot!.adoptedStyleSheets[0];

    expect(sheetIn(nested.container)).toBe(sheetIn(both.container));
  });

  it('works without a provider', () => {
    const { container } = render(<TextField />);

    expect(fieldIn(container)).toBeInstanceOf(TextFieldElement);
  });

  it('sets its props as the element\'s properties, and their defaults when they go', () => {
    const { container, rerender } = render(
      <TextField name="email" label="Email" required maxLength={20} autoComplete="email" defaultValue="a@b.c" />,
    );
    const field = fieldIn(container);

    expect(field.name).toBe('email');
    expect(field.label).toBe('Email');
    expect(field.required).toBe(true);
    expect(field.maxLength).toBe(20);
    expect(field.autocomplete).toBe('email');
    expect(field.value).toBe('a@b.c');

    rerender(<TextField name="email" />);

    expect(field.required).toBe(false);
    expect(field.maxLength).toBe(Infinity);
    expect(field.autocomplete).toBe('off');
  });

  it('sets a controlled value, and reports the user\'s changes and the blur', () => {
    const onChange = vi.fn();
    const onBlur = vi.fn();
    const { container, rerender } = render(<TextField value="one" onChange={onChange} onBlur={onBlur} />);
    const field = fieldIn(container);
    const input = inputOf(field);

    expect(field.value).toBe('one');

    act(() => {
      input.value = 'two';
      input.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
      input.dispatchEvent(new FocusEvent('focusout', { bubbles: true, composed: true }));
    });

    expect(onChange).toHaveBeenCalledWith('two');
    expect(onBlur).toHaveBeenCalledOnce();

    rerender(<TextField value="three" onChange={onChange} />);
    expect(field.value).toBe('three');
  });

  it('gives the element to its ref', () => {
    const ref = createRef<TextFieldElement>();
    const { unmount } = render(<TextField ref={ref} />);

    expect(ref.current).toBeInstanceOf(TextFieldElement);

    unmount();
    expect(ref.current).toBeNull();
  });

  it('has the element in the app\'s first effects, with its props set', () => {
    const seen: unknown[] = [];

    function App() {
      const ref = useRef<TextFieldElement>(null);

      useLayoutEffect(() => {
        seen.push(ref.current?.label);
      }, []);

      useEffect(() => {
        seen.push(ref.current?.label);
      }, []);

      return <TextField ref={ref} label="Name" />;
    }

    render(<App />);

    expect(seen).toEqual(['Name', 'Name']);
  });
});

describe('clearable and start', () => {
  it('sets clearable, and renders start into the slot start', () => {
    const { container, rerender } = render(
      <TextField clearable startContent={<button type="button">Contains</button>} />,
    );
    const field = fieldIn(container);
    const slotted = field.querySelector('[slot="start"]')!;

    expect(field.clearable).toBe(true);
    expect(slotted.textContent).toBe('Contains');

    rerender(<TextField />);
    expect(field.clearable).toBe(false);
    expect(field.querySelector('[slot="start"]')).toBeNull();
  });

  it('reports its own changes only, but the blur of what is in `start` too', () => {
    const onChange = vi.fn();
    const onBlur = vi.fn();
    const { container } = render(<TextField startContent={<input />} onChange={onChange} onBlur={onBlur} />);
    const inner = container.querySelector('input')!;

    inner.dispatchEvent(new Event('input', { bubbles: true }));
    expect(onChange).not.toHaveBeenCalled();

    inner.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
    expect(onBlur).toHaveBeenCalledOnce();
  });
});

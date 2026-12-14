import { act, render } from '@testing-library/react';
import { useState } from 'react';
import { createPortal } from 'react-dom';
import { describe, expect, it, vi } from 'vitest';

import type { I18nAdapter } from '../../main/index.js';
import { AppRootElement, NumberFieldElement } from '../../main/index.js';
import { AppRoot, NumberField } from '../../main/react/index.js';

const adapterOf = (locale: string): I18nAdapter => ({ currentLocale: () => locale, translate: () => null });

const GERMAN = adapterOf('de-DE');

const FRENCH = adapterOf('fr-FR');

customElements.define('dom-ui-app-root', class extends AppRootElement {});

// The text of the first number field inside (also inside a provider's element).
const shownIn = (root: ParentNode) => {
  const field = [...root.querySelectorAll('*')].find((each) => each instanceof NumberFieldElement)!;

  return field.shadowRoot!.querySelector('input')!.value;
};

describe('NumberField', () => {
  it('sets its props, and reports the user\'s changes', () => {
    const onChange = vi.fn();
    const { container } = render(<NumberField label="Amount" value={42} min={0} onChange={onChange} />);
    const field = container.firstElementChild as NumberFieldElement;
    const input = field.shadowRoot!.querySelector('input')!;

    expect(field.localName).toMatch(/^internal-number-field-\d+$/);
    expect(field.value).toBe(42);
    expect(field.min).toBe(0);

    act(() => {
      input.value = '43';
      input.dispatchEvent(new Event('input', { bubbles: true, composed: true }));
    });
    expect(onChange).toHaveBeenCalledWith(43);
  });

  it('takes the provider above it in React across a portal, also its changes', () => {
    const outside = document.createElement('div');

    document.body.append(outside);

    let switchToFrench = () => {};

    function Form() {
      const [adapter, setAdapter] = useState(GERMAN);

      switchToFrench = () => setAdapter(FRENCH);

      return (
        <AppRoot i18n={adapter}>
          {createPortal(<NumberField value={1234.5} />, outside)}
        </AppRoot>
      );
    }

    render(<Form />);

    expect(shownIn(outside)).toBe('1.234,5');

    act(() => switchToFrench());

    expect(shownIn(outside)).toBe('1\u202f234,5');
  });

  it('leaves a field to a provider element above its React root when React has none', () => {
    const outer = document.createElement('dom-ui-app-root') as AppRootElement;
    const container = document.createElement('div');

    outer.i18n = GERMAN;
    outer.append(container);
    document.body.append(outer);
    render(<NumberField value={1234.5} />, { container });

    expect(shownIn(container)).toBe('1.234,5');
  });
});

import { describe, expect, it } from 'vitest';

import type { I18nAdapter } from '../../../main/index.js';
import { AppRootElement, NumberFieldElement } from '../../../main/index.js';

customElements.define('test-browser-ui-app-root', class extends AppRootElement {});
customElements.define('test-browser-provided-number-field', class extends NumberFieldElement {});

const germanI18n: I18nAdapter = { currentLocale: () => 'de-DE', translate: () => null };

const frenchI18n: I18nAdapter = { currentLocale: () => 'fr-FR', translate: () => null };

const provider = (): AppRootElement => document.createElement('test-browser-ui-app-root') as AppRootElement;

// The value in the field's locale: the adapter it has.
const fieldWith = (value: number): NumberFieldElement => {
  const field = document.createElement('test-browser-provided-number-field') as NumberFieldElement;

  field.value = value;

  return field;
};

const shown = (field: NumberFieldElement) => field.shadowRoot!.querySelector('input')!.value;

// In the browser: jsdom keeps a moved element's slot assignment, so its events still pass the old provider.
describe('AppRootElement', () => {
  it('configures a field moved into another provider by that one, and one moved out by none', () => {
    const german = provider();
    const french = provider();
    const field = fieldWith(1234.5);

    german.i18n = germanI18n;
    french.i18n = frenchI18n;
    german.append(field);
    document.body.append(german, french);
    french.append(field);

    expect(shown(field)).toBe('1 234,5');

    // No longer the German provider's.
    german.i18n = null;
    document.body.append(field);

    expect(shown(field)).toBe('1,234.5');
  });
});

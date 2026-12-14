import { describe, expect, it } from 'vitest';

import type { I18nAdapter } from '../../../main/index.js';
import { AppRootElement, DateFieldElement, NumberFieldElement } from '../../../main/index.js';
import { createUiTheme } from '../../../main/themes/index.js';

customElements.define('test-ui-app-root', class extends AppRootElement {});
customElements.define('test-provided-number-field', class extends NumberFieldElement {});
customElements.define('test-provided-date-field', class extends DateFieldElement {});

const GERMAN: I18nAdapter = { currentLocale: () => 'de-DE', translate: () => null };

const FRENCH: I18nAdapter = { currentLocale: () => 'fr-FR', translate: () => null };

const ROUND = createUiTheme({ borderRadius: '7px' });

const provider = (): AppRootElement => document.createElement('test-ui-app-root') as AppRootElement;

// The value in the field's locale: the adapter it has.
const fieldWith = (value: number): NumberFieldElement => {
  const field = document.createElement('test-provided-number-field') as NumberFieldElement;

  field.value = value;

  return field;
};

const shown = (field: NumberFieldElement) => field.shadowRoot!.querySelector('input')!.value;

const sheetOf = (field: HTMLElement) => field.shadowRoot!.adoptedStyleSheets[0];

describe('AppRootElement', () => {
  it('gives the fields inside its adapter and theme, and follows their changes in place', () => {
    const outer = provider();
    const field = fieldWith(1234.5);
    const plainSheet = sheetOf(field);

    outer.i18n = GERMAN;
    outer.append(field);
    document.body.append(outer);

    expect(shown(field)).toBe('1.234,5');

    outer.theme = ROUND;

    expect(sheetOf(field)).not.toBe(plainSheet);

    const roundSheet = sheetOf(field);

    // The same values in a new object: no change.
    outer.theme = createUiTheme({ borderRadius: '7px' });

    expect(sheetOf(field)).toBe(roundSheet);

    outer.theme = null;

    expect(sheetOf(field)).toBe(plainSheet);
  });

  it('takes from the outer provider what it leaves out', () => {
    const outer = provider();
    const inner = provider();
    const field = fieldWith(1234.5);

    outer.i18n = GERMAN;
    inner.theme = ROUND;
    inner.append(field);
    outer.append(inner);
    document.body.append(outer);

    expect(shown(field)).toBe('1.234,5');

    inner.i18n = FRENCH;

    expect(shown(field)).toBe('1 234,5');
  });

  it('an element outside every provider takes the page\'s: the first in the document that is in no other', () => {
    document.body.replaceChildren();

    const page = provider();
    const inner = provider();
    const second = provider();
    const outside = fieldWith(1234.5);

    page.i18n = GERMAN;
    inner.i18n = FRENCH;
    second.i18n = FRENCH;
    page.append(inner);
    // The field first: it asks again when a provider comes.
    document.body.append(outside);
    expect(shown(outside)).toBe('1,234.5');

    document.body.append(page, second);
    expect(shown(outside)).toBe('1.234,5');

    // It follows the page's provider.
    page.i18n = FRENCH;
    expect(shown(outside)).toBe('1\u202f234,5');

    // A provider outside every other is a root: it takes nothing from the page's.
    const root = provider();
    const rooted = fieldWith(1234.5);

    root.theme = ROUND;
    root.append(rooted);
    document.body.append(root);
    expect(shown(rooted)).toBe('1,234.5');

    document.body.replaceChildren();
  });

  it('reaches fields in shadow roots', () => {
    const outer = provider();
    const host = document.createElement('div');
    const field = fieldWith(1234.5);

    host.attachShadow({ mode: 'open' }).append(field);
    outer.i18n = GERMAN;
    outer.append(host);
    document.body.append(outer);

    expect(shown(field)).toBe('1.234,5');
  });

  it('configures fields connected before it was defined', () => {
    const outer = document.createElement('test-late-ui-app-root') as AppRootElement;
    const field = fieldWith(1234.5);

    outer.append(field);
    document.body.append(outer);

    expect(shown(field)).toBe('1,234.5');

    customElements.define('test-late-ui-app-root', class extends AppRootElement {});
    outer.i18n = GERMAN;

    expect(shown(field)).toBe('1.234,5');
  });

  it('keeps the value and the mode of a date field when a new theme makes its picker anew', () => {
    const outer = provider();
    const field = document.createElement('test-provided-date-field') as DateFieldElement;

    field.selectionMode = 'month';
    field.value = '2026-12';
    outer.append(field);
    document.body.append(outer);
    outer.theme = ROUND;

    expect(field.value).toBe('2026-12');

    field.value = '2027-01';

    expect(field.value).toBe('2027-01');
  });
});

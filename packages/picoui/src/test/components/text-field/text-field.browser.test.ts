import { afterEach, describe, expect, it, vi } from 'vitest';

import { AppRootElement, DateFieldElement, SelectFieldElement, TextFieldElement } from '../../../main/index.js';
import { createTheme } from '../../../main/themes/index.js';

customElements.define('browser-text-field', class extends TextFieldElement {});
customElements.define('browser-select-field', class extends SelectFieldElement {});
customElements.define('browser-date-field', class extends DateFieldElement {});
customElements.define(
  'browser-themed-provider',
  class extends AppRootElement {
    constructor() {
      super();
      this.theme = createTheme({ borderRadius: '7px', focusRingOffset: '3px' });
    }
  },
);

afterEach(() => {
  document.body.replaceChildren();
});

function mountForm(html: string): { form: HTMLFormElement; field: TextFieldElement } {
  document.body.innerHTML = `<form>${html}</form>`;

  const form = document.querySelector('form')!;

  return { form, field: form.querySelector<TextFieldElement>('browser-text-field')! };
}

const errorOf = (field: TextFieldElement) => field.shadowRoot!.querySelector<HTMLElement>('[part="error"]')!;

describe('TextFieldElement in a form', () => {
  it('submits its value under its name', () => {
    const { form, field } = mountForm('<browser-text-field name="city" value="Berlin"></browser-text-field>');

    expect(new FormData(form).get('city')).toBe('Berlin');

    field.value = 'Paris';
    expect(new FormData(form).get('city')).toBe('Paris');
    expect(field.form).toBe(form);
  });

  it('stops an invalid form\'s submit, shows its message and takes the focus', () => {
    const { form, field } = mountForm('<browser-text-field name="city" required></browser-text-field>');
    let submitted = false;

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      submitted = true;
    });

    expect(field.checkValidity()).toBe(false);
    expect(errorOf(field).hidden).toBe(true);
    expect(field.validity.valueMissing).toBe(true);

    form.requestSubmit();

    expect(submitted).toBe(false);
    expect(errorOf(field).hidden).toBe(false);
    expect(document.activeElement).toBe(field);

    field.value = 'Rome';
    form.requestSubmit();
    expect(submitted).toBe(true);
  });

  it('follows the form\'s reset and a disabled fieldset', () => {
    document.body.innerHTML =
      '<form><fieldset><browser-text-field name="city" value="Berlin"></browser-text-field></fieldset></form>';

    const form = document.querySelector('form')!;
    const field = form.querySelector<TextFieldElement>('browser-text-field')!;

    field.value = 'Paris';
    form.reset();
    expect(field.value).toBe('Berlin');

    form.querySelector('fieldset')!.disabled = true;
    expect(field.shadowRoot!.querySelector('input')!.disabled).toBe(true);
    expect(new FormData(form).has('city')).toBe(false);
  });
});

describe('TextFieldElement with a theme', () => {
  it('takes its look from the theme', () => {
    document.body.innerHTML =
      '<browser-themed-provider><browser-text-field></browser-text-field></browser-themed-provider>';

    const frame = document.querySelector('browser-text-field')!.shadowRoot!.querySelector('[part="frame"]')!;

    expect(getComputedStyle(frame).borderTopLeftRadius).toBe('7px');
  });

  it('the focus ring at the offset of the theme, inside the frame by default', () => {
    const offsetIn = (html: string): string => {
      document.body.innerHTML = html;

      const field = document.querySelector<TextFieldElement>('browser-text-field')!;

      field.focus();

      return getComputedStyle(field.shadowRoot!.querySelector('[part="frame"]')!).outlineOffset;
    };

    expect(offsetIn('<browser-themed-provider><browser-text-field></browser-text-field></browser-themed-provider>'))
      .toBe('3px');
    // Without a provider on the page: the default theme.
    // Without a provider on the page: the default theme, whose ring of 2px is all inside the frame, so no scroll area
    // around the field cuts it.
    expect(offsetIn('<browser-text-field></browser-text-field>')).toBe('-2px');
  });
});

describe('the bottom line of the frame', () => {
  it('has the theme\'s own color, and the danger color while the field is invalid', async () => {
    document.body.innerHTML =
      '<browser-themed-provider><browser-text-field required></browser-text-field></browser-themed-provider>';

    const provider = document.querySelector<AppRootElement>('browser-themed-provider')!;
    const field = document.querySelector<TextFieldElement>('browser-text-field')!;

    provider.theme = createTheme({
      borderColor: 'rgb(1, 1, 1)',
      fieldBorderBottomColor: 'rgb(2, 2, 2)',
      dangerColor: 'rgb(3, 3, 3)',
    });

    const frame = getComputedStyle(field.shadowRoot!.querySelector('.frame')!);

    expect([frame.borderTopColor, frame.borderBottomColor]).toEqual(['rgb(1, 1, 1)', 'rgb(2, 2, 2)']);
    field.reportValidity();
    // It renders the message in its next update.
    await vi.waitFor(() => expect(frame.borderBottomColor).toBe('rgb(3, 3, 3)'));
  });
});

describe('the focus', () => {
  const mountThemed = (fieldFocusIndicator: 'ring' | 'line') => {
    document.body.innerHTML =
      '<browser-themed-provider><browser-text-field></browser-text-field></browser-themed-provider>';
    document.querySelector<AppRootElement>('browser-themed-provider')!.theme = createTheme({
      accentColor: 'rgb(1, 1, 1)',
      fieldFocusIndicator,
    });

    const field = document.querySelector<TextFieldElement>('browser-text-field')!;

    return { field, frame: getComputedStyle(field.shadowRoot!.querySelector('.frame')!) };
  };

  it('is a ring by default', () => {
    const { field, frame } = mountThemed('ring');

    field.focus();
    expect(frame.outlineColor).toBe('rgb(1, 1, 1)');
    expect(frame.backgroundImage).toBe('none');
  });

  it('is a line that grows at the bottom of the frame, with the theme\'s `line`', async () => {
    const { field, frame } = mountThemed('line');

    expect(frame.backgroundSize).toMatch(/^0(px)? 2px/);
    field.focus();
    expect(frame.outlineColor).toBe('rgba(0, 0, 0, 0)');
    await vi.waitFor(() => expect(frame.backgroundSize).toMatch(/^100% 2px/));
    expect(frame.backgroundImage).toContain('rgb(1, 1, 1)');
    field.blur();
    await vi.waitFor(() => expect(frame.backgroundSize).toMatch(/^0(px|%)? 2px/));
  });
});

describe('the size of the text', () => {
  it('is the theme\'s, not the page\'s: in the text field, the select and the date field', () => {
    document.body.innerHTML = `
      <div style="font-size: 30px">
        <browser-text-field></browser-text-field>
        <browser-select-field></browser-select-field>
        <browser-date-field></browser-date-field>
        <browser-select-field variant="subtle"></browser-select-field>
      </div>`;

    const sizes = [...document.querySelectorAll('div > *')].map((field) =>
      getComputedStyle(field.shadowRoot!.querySelector('.input')!).fontSize
    );

    expect(sizes).toEqual(['14px', '14px', '14px', '30px']);
  });
});

describe('the subtle select', () => {
  it('is as wide as its value, else its placeholder', () => {
    document.body.innerHTML =
      '<browser-select-field variant="subtle" placeholder="Pick" required></browser-select-field>';

    const field = document.querySelector<SelectFieldElement>('browser-select-field')!;

    // Through the shadow root: reading it runs a pending render.
    const width = () => field.shadowRoot!.querySelector('.frame')!.getBoundingClientRect().width;

    field.options = [{ value: 'a', label: 'A' }, { value: 'b', label: 'A much longer label' }];

    const empty = width();

    field.value = 'a';
    const short = width();

    field.value = 'b';
    const long = width();

    expect(short).toBeLessThan(empty);
    expect(long).toBeGreaterThan(empty);
  });
});

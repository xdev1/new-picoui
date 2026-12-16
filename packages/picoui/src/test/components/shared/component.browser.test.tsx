/** @jsxRuntime classic */
/** @jsx h */
/** @jsxFrag Fragment */
import { describe, expect, it } from 'vitest';

import type { FormValidity } from '../../../main/components/shared/component.js';
import { createHost, css, faceComponent } from '../../../main/components/shared/component.js';
import { h } from '../../../main/components/shared/vdom/vdom.js';
import { AppRootElement } from '../../../main/index.js';
import { createUiTheme } from '../../../main/themes/index.js';

// What jsdom cannot do: a constructed stylesheet in a shadow root, and form association.

const fieldStyles = css`
  input {
    border-radius: var(--param-border-radius);
  }
`;

class BrowserFieldElement extends faceComponent({
  props: {
    name: {
      type: String,
      default: '',
      attr: { reflected: true },
    },
    value: {
      type: String,
      default: '',
      attr: {},
    },
    required: {
      type: Boolean,
      default: false,
      attr: { reflected: true },
    },
  },
  styles: fieldStyles,
}) {
  readonly host = createHost(
    this,
    () => <input value={this.value} disabled={this.host.formDisabled} />,
    () => this.#validate(),
  );

  #validate(): FormValidity | undefined {
    return this.required && this.value === ''
      ? { flags: { valueMissing: true }, message: 'Please fill in this field.' }
      : undefined;
  }
}

class BrowserChoicesElement extends faceComponent({
  props: {
    name: {
      type: String,
      default: '',
      attr: { reflected: true },
    },
    values: {
      type: Array,
      default: [] as readonly string[],
    },
  },
}) {
  readonly host = createHost(this);
}

class BrowserCheckElement extends faceComponent({
  props: {
    name: {
      type: String,
      default: '',
      attr: { reflected: true },
    },
    checked: {
      type: Boolean,
      default: false,
      attr: {},
    },
  },
}) {
  readonly host = createHost(this);
}

customElements.define('browser-component-field', BrowserFieldElement);
customElements.define('browser-component-choices', BrowserChoicesElement);
customElements.define('browser-component-check', BrowserCheckElement);

customElements.define(
  'browser-component-provider',
  class extends AppRootElement {
    constructor() {
      super();
      this.theme = createUiTheme({ borderRadius: '7px' });
    }
  },
);

function mount<E extends Element>(html: string, selector: string): E {
  document.body.innerHTML = html;

  const element = document.body.querySelector<E>(selector);

  if (element === null) {
    throw new Error(`Not found: ${selector}`);
  }

  return element;
}

function inputOf(field: BrowserFieldElement): HTMLInputElement {
  const input = field.shadowRoot?.querySelector('input');

  if (input === null || input === undefined) {
    throw new Error('The field has no input.');
  }

  return input;
}

describe('the styles', () => {
  it('are adopted with the default theme without a provider', () => {
    const field = mount<BrowserFieldElement>(
      '<browser-component-field></browser-component-field>',
      'browser-component-field',
    );

    expect(field.shadowRoot?.adoptedStyleSheets).toEqual([fieldStyles.styleSheet(createUiTheme())]);
  });

  it('are adopted with the provider\'s theme', () => {
    const field = mount<BrowserFieldElement>(
      '<browser-component-provider><browser-component-field></browser-component-field></browser-component-provider>',
      'browser-component-field',
    );

    expect(getComputedStyle(inputOf(field)).borderTopLeftRadius).toBe('7px');
  });
});

describe('a form-associated element in a form', () => {
  it('has the form\'s members', () => {
    const field = mount<BrowserFieldElement>(
      '<form><browser-component-field name="user"></browser-component-field></form>',
      'browser-component-field',
    );

    expect(field.form).toBe(document.body.querySelector('form'));
    expect(field.willValidate).toBe(true);
  });

  it('submits its value under its name', () => {
    const field = mount<BrowserFieldElement>(
      '<form><browser-component-field name="user" value="Jane"></browser-component-field></form>',
      'browser-component-field',
    );

    expect(new FormData(field.form ?? undefined).get('user')).toBe('Jane');

    field.value = 'John';

    expect(new FormData(field.form ?? undefined).get('user')).toBe('John');
  });

  it('submits an entry for each of its values', () => {
    const choices = mount<BrowserChoicesElement>(
      '<form><browser-component-choices name="tags"></browser-component-choices></form>',
      'browser-component-choices',
    );

    choices.values = ['a', 'b'];

    expect(new FormData(choices.form ?? undefined).getAll('tags')).toEqual(['a', 'b']);
  });

  it('submits `on` only while it is checked', () => {
    const check = mount<BrowserCheckElement>(
      '<form><browser-component-check name="agree"></browser-component-check></form>',
      'browser-component-check',
    );

    expect(new FormData(check.form ?? undefined).has('agree')).toBe(false);

    check.checked = true;

    expect(new FormData(check.form ?? undefined).get('agree')).toBe('on');
  });

  it('goes back to its start value on the form\'s reset', () => {
    const field = mount<BrowserFieldElement>(
      '<form><browser-component-field name="user" value="Jane"></browser-component-field></form>',
      'browser-component-field',
    );

    field.value = 'John';
    field.form?.reset();

    expect(field.value).toBe('Jane');
    expect(inputOf(field).value).toBe('Jane');
    expect(new FormData(field.form ?? undefined).get('user')).toBe('Jane');
  });

  it('knows a disabled fieldset around it', () => {
    const field = mount<BrowserFieldElement>(
      '<form><fieldset><browser-component-field name="user"></browser-component-field></fieldset></form>',
      'browser-component-field',
    );

    const fieldset = document.body.querySelector('fieldset');

    expect(field.host.formDisabled).toBe(false);

    fieldset?.toggleAttribute('disabled', true);

    expect(field.host.formDisabled).toBe(true);
    expect(inputOf(field).disabled).toBe(true);

    fieldset?.toggleAttribute('disabled', false);

    expect(field.host.formDisabled).toBe(false);
  });

  it('is valid as its validate says, at once', () => {
    const field = mount<BrowserFieldElement>(
      '<form><browser-component-field name="user" required></browser-component-field></form>',
      'browser-component-field',
    );

    expect(field.checkValidity()).toBe(false);
    expect(field.validity.valueMissing).toBe(true);
    expect(field.validationMessage).toBe('Please fill in this field.');
    expect(field.form?.checkValidity()).toBe(false);

    field.value = 'Jane';

    expect(field.checkValidity()).toBe(true);
    expect(field.form?.checkValidity()).toBe(true);
  });
});

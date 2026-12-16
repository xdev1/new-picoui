import { afterEach } from 'vitest';

afterEach(() => {
  document.body.replaceChildren();
});

// jsdom has no form association (it is tested in the browser mode, see `*.browser.test.ts`). Its validity stands in:
// what the element gives `setValidity`, read back like the browser's (`validity`, `validationMessage`,
// `checkValidity()` and `reportValidity()` with their `invalid` event); no form, so no submit and no reset.
if (!('setValidity' in ElementInternals.prototype)) {
  type ShimValidity = { flags: ValidityStateFlags; message: string };

  const hosts = new WeakMap<ElementInternals, HTMLElement>();
  const validities = new WeakMap<ElementInternals, ShimValidity>();
  const attachInternals = HTMLElement.prototype.attachInternals;

  const isValid = (internals: ElementInternals) => !Object.values(validities.get(internals)?.flags ?? {}).some(Boolean);

  const check = (internals: ElementInternals) => {
    const valid = isValid(internals);

    if (!valid) {
      hosts.get(internals)?.dispatchEvent(new Event('invalid', { cancelable: true }));
    }

    return valid;
  };

  HTMLElement.prototype.attachInternals = function(this: HTMLElement) {
    const internals = attachInternals.call(this);

    hosts.set(internals, this);

    return internals;
  };

  Object.defineProperties(ElementInternals.prototype, {
    setFormValue: { value: () => {} },
    setValidity: {
      value(this: ElementInternals, flags: ValidityStateFlags = {}, message = '') {
        validities.set(this, { flags, message });
      },
    },
    validity: {
      get(this: ElementInternals) {
        return { ...validities.get(this)?.flags, valid: isValid(this) };
      },
    },
    validationMessage: {
      get(this: ElementInternals) {
        return isValid(this) ? '' : (validities.get(this)?.message ?? '');
      },
    },
    willValidate: { get: () => true },
    form: { get: () => null },
    checkValidity: {
      value(this: ElementInternals) {
        return check(this);
      },
    },
    reportValidity: {
      value(this: ElementInternals) {
        return check(this);
      },
    },
  });
}

// jsdom has no `reportError`: an `error` event on the window stands in.
globalThis.reportError ??= (error: unknown) => {
  window.dispatchEvent(new ErrorEvent('error', { error, message: String(error), cancelable: true }));
};

// jsdom has no layout, so no `scrollIntoView` either (the combo scrolls the highlighted option into view).
Element.prototype.scrollIntoView ??= () => {};

// jsdom has no `adoptedStyleSheets` (the browsers do), or keeps none of a shadow root: a plain array stands in.
for (const type of [Document, ShadowRoot]) {
  const sheets = new WeakMap<object, CSSStyleSheet[]>();

  if (Object.getOwnPropertyDescriptor(type.prototype, 'adoptedStyleSheets')?.get === undefined) {
    Object.defineProperty(type.prototype, 'adoptedStyleSheets', {
      configurable: true,
      get(this: object) {
        return sheets.get(this) ?? [];
      },
      set(this: object, value: CSSStyleSheet[]) {
        sheets.set(this, value);
      },
    });
  }
}

// jsdom has no popover API.
HTMLElement.prototype.showPopover ??= function(this: HTMLElement) {
  this.toggleAttribute('data-popover-open', true);
};

HTMLElement.prototype.hidePopover ??= function(this: HTMLElement) {
  this.removeAttribute('data-popover-open');
};

// jsdom has no modal dialogs.
HTMLDialogElement.prototype.showModal ??= function(this: HTMLDialogElement) {
  this.open = true;
};

HTMLDialogElement.prototype.close ??= function(this: HTMLDialogElement) {
  if (this.open) {
    this.open = false;
    this.dispatchEvent(new Event('close'));
  }
};

// Node has its own `URL.createObjectURL`, which does not know the `File` of jsdom.
URL.createObjectURL = () => 'blob:test';
URL.revokeObjectURL = () => {};

// jsdom has no layout, so no `ResizeObserver` either (the data table watches its width): one that never reports.
globalThis.ResizeObserver ??= class {
  observe(): void {}

  unobserve(): void {}

  disconnect(): void {}
};

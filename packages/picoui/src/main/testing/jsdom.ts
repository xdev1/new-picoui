export {};

// What jsdom lacks of the browser and the elements need, as stand-ins: the setup file of an app's tests in jsdom
// (`setupFiles: ['picoui/testing/jsdom']`), and of this package's own. Each only where jsdom has none: a jsdom that
// gets the real thing keeps it. No test library in it: it runs with any.

// No form association. Its validity stands in: what the element gives `setValidity`, read back like the browser's
// (`validity`, `validationMessage`, `checkValidity()` and `reportValidity()` with their `invalid` event); no form, so
// no submit and no reset.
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

// No `reportError`: an `error` event on the window stands in.
globalThis.reportError ??= (error: unknown) => {
  window.dispatchEvent(new ErrorEvent('error', { error, message: String(error), cancelable: true }));
};

// No layout, so no `scrollIntoView` either (the combo scrolls the highlighted option into view).
Element.prototype.scrollIntoView ??= () => {};

// No `adoptedStyleSheets`, or none kept of a shadow root: a plain array stands in.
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

// No popover API, but jsdom's stylesheet hides every element with a `popover` attribute. A shown one is marked
// (`data-popover-open`), matches `:popover-open` in `matches()`, and is displayed, so a test finds what is in it (a
// select's options, a menu's items) as a user would. No top layer and no light dismiss (Escape, a press outside).
if (typeof HTMLElement.prototype.showPopover !== 'function') {
  const OPEN = 'data-popover-open';
  const matches = Element.prototype.matches;

  HTMLElement.prototype.showPopover = function(this: HTMLElement) {
    this.toggleAttribute(OPEN, true);
    this.style.display = 'block';
  };

  HTMLElement.prototype.hidePopover = function(this: HTMLElement) {
    this.removeAttribute(OPEN);
    this.style.removeProperty('display');

    // As it was before it was shown: no empty attribute left behind.
    if (this.style.length === 0) {
      this.removeAttribute('style');
    }
  };

  const matchesOpen = function(this: Element, selectors: string): boolean {
    return selectors === ':popover-open' ? this.hasAttribute(OPEN) : matches.call(this, selectors);
  };

  Element.prototype.matches = matchesOpen as typeof matches;
}

// No modal dialogs.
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

// No layout, so no `ResizeObserver` either (the data table watches its width): one that never reports.
globalThis.ResizeObserver ??= class {
  observe(): void {}

  unobserve(): void {}

  disconnect(): void {}
};

// No media queries (the dialogs and the toasts ask for reduced motion): none ever matches.
globalThis.matchMedia ??= (query: string) => {
  const list = new EventTarget();

  return Object.assign(list, {
    matches: false,
    media: query,
    onchange: null,
    addListener() {},
    removeListener() {},
  }) as MediaQueryList;
};

// No Web Animations (the dialogs and the toasts animate): an animation that is finished at once, its `finish` event
// in a microtask, so a handler set right after `animate()` is called.
Element.prototype.animate ??= function(this: Element) {
  const target = new EventTarget();

  const animation = Object.assign(target, {
    playState: 'running',
    onfinish: null as ((event: Event) => void) | null,
    oncancel: null as ((event: Event) => void) | null,
    finished: Promise.resolve(),
    cancel() {},
    finish() {},
    pause() {},
    play() {},
    commitStyles() {},
    persist() {},
  });

  queueMicrotask(() => {
    const event = new Event('finish');

    animation.playState = 'finished';
    animation.onfinish?.(event);
    target.dispatchEvent(event);
  });

  return animation as unknown as Animation;
};

Element.prototype.getAnimations ??= () => [];

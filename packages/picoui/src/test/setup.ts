import { afterEach } from 'vitest';

afterEach(() => {
  document.body.replaceChildren();
});

// jsdom has no form association (it is tested in the browser mode, see `*.browser.test.ts`).
ElementInternals.prototype.setFormValue ??= () => {};
ElementInternals.prototype.setValidity ??= () => {};

// jsdom has no layout, so no `scrollIntoView` either (the combo scrolls the highlighted option into view).
Element.prototype.scrollIntoView ??= () => {};

// jsdom has no `adoptedStyleSheets` on a document (the browsers do): a plain array stands in.
if (!('adoptedStyleSheets' in Document.prototype)) {
  const sheets = new WeakMap<Document, CSSStyleSheet[]>();

  Object.defineProperty(Document.prototype, 'adoptedStyleSheets', {
    get(this: Document) {
      return sheets.get(this) ?? [];
    },
    set(this: Document, value: CSSStyleSheet[]) {
      sheets.set(this, value);
    },
  });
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

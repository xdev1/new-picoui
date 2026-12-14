import type { TabsOwner } from './tab-channel.js';
import { syncTabs } from './tab-channel.js';

export { notifyOwner, TabElement };

/**
 * A tab of a `TabsElement` (a direct child of it): its content is its label (text, icons), its `value` names the
 * `TabPanelElement` it shows. No shadow root: the tab is the element itself (`role="tab"`), styled by its owner.
 * Whether it is selected and in the Tab order is the owner's business (`aria-selected`, `tabIndex`).
 */
class TabElement extends HTMLElement {
  static readonly observedAttributes = ['value', 'disabled'];

  /** The value that pairs it with its panel and that the owner's `value` names. */
  get value(): string {
    return this.getAttribute('value') ?? '';
  }

  set value(value: string) {
    this.setAttribute('value', value);
  }

  /** A disabled tab cannot be chosen; the arrow keys skip it. */
  get disabled(): boolean {
    return this.hasAttribute('disabled');
  }

  set disabled(value: boolean) {
    this.toggleAttribute('disabled', Boolean(value));
  }

  /** Whether it is the owner's selected tab. */
  get selected(): boolean {
    return this.getAttribute('aria-selected') === 'true';
  }

  connectedCallback(): void {
    this.setAttribute('role', 'tab');

    if (!this.hasAttribute('tabindex')) {
      this.tabIndex = -1;
    }
  }

  attributeChangedCallback(name: string): void {
    if (name === 'disabled') {
      this.setAttribute('aria-disabled', String(this.disabled));
    }

    notifyOwner(this);
  }
}

// A tab's or a panel's change, told to its owner.
function notifyOwner(element: HTMLElement): void {
  const owner = element.parentElement;

  if (owner !== null && syncTabs in owner) {
    (owner as unknown as TabsOwner)[syncTabs]();
  }
}

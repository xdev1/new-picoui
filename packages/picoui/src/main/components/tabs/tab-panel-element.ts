import { notifyOwner } from './tab-element.js';

export { TabPanelElement };

/**
 * The content of a tab of a `TabsElement` (a direct child of it, in its slot `panel`, which it sets itself), paired
 * with its `TabElement` by the same `value`. No shadow root. Only the selected tab's panel shows; the others stay in
 * the DOM, `hidden`, so their content keeps its state (a form, a scroll position).
 */
class TabPanelElement extends HTMLElement {
  static readonly observedAttributes = ['value'];

  /** The value of its tab. */
  get value(): string {
    return this.getAttribute('value') ?? '';
  }

  set value(value: string) {
    this.setAttribute('value', value);
  }

  /** Whether it is the selected tab's panel. */
  get active(): boolean {
    return !this.hidden;
  }

  connectedCallback(): void {
    this.setAttribute('role', 'tabpanel');
    this.slot = 'panel';

    if (!this.hasAttribute('tabindex')) {
      this.tabIndex = 0;
    }
  }

  attributeChangedCallback(): void {
    notifyOwner(this);
  }
}

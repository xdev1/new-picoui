import type * as api from '../../api/elements/breadcrumb-item/breadcrumb-item-element.js';
import type { BreadcrumbItem } from '../../index.js';
import type { ItemsOwner } from '../breadcrumb/item-channel.js';
import { readItem, syncItems } from '../breadcrumb/item-channel.js';
import { component, createHost } from '../shared/component.js';

export { BreadcrumbItemElement };

/**
 * An entry of a breadcrumb, as its direct child: for a page that writes its entries as markup, in place of the
 * breadcrumb's property `items`. Its text is the entry's label, `href` where it leads (the last one, the current
 * page, needs none). Never shown itself: the breadcrumb reads it and follows its changes.
 *
 * The app registers it under a tag of its choice (the breadcrumb finds it by its class, not by its tag):
 * ```html
 * <app-breadcrumb>
 *   <app-breadcrumb-item href="/boards">Boards</app-breadcrumb-item>
 *   <app-breadcrumb-item>Supervisory Board</app-breadcrumb-item>
 * </app-breadcrumb>
 * ```
 */
class BreadcrumbItemElement extends component({
  props: {
    href: {
      type: String,
      default: '',
      attr: { reflected: true },
    },
  },
}) implements api.BreadcrumbItemElement {
  readonly #host = createHost(this);

  // Its text is its label: a change of it is a change of the entry.
  readonly #observer = new MutationObserver(() => this.#notify());

  // The breadcrumb it is a child of while connected: told when it leaves, too.
  #owner: Element | null = null;

  constructor() {
    super();

    this.#host.addController({
      hostConnected: () => {
        this.hidden = true;
        this.#owner = this.parentElement;
        this.#observer.observe(this, { childList: true, characterData: true, subtree: true });
        this.#notify();
      },
      hostDisconnected: () => {
        this.#observer.disconnect();
        this.#notify();
        this.#owner = null;
      },
      hostUpdate: () => this.#notify(),
    });
  }

  /** What the user sees: the element's text, without the white space around it. */
  get label(): string {
    return (this.textContent ?? '').trim();
  }

  set label(label: string) {
    this.textContent = label;
  }

  /** Internal: the entry as the breadcrumb takes it. */
  [readItem](): BreadcrumbItem {
    const href = this.href;

    return { label: this.label, ...(href === '' ? {} : { href }) };
  }

  #notify(): void {
    const owner = this.#owner;

    if (owner !== null && syncItems in owner) {
      (owner as unknown as ItemsOwner)[syncItems]();
    }
  }
}

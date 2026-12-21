import type * as api from '../../api/elements/tab/tab-element.js';
import { component, createHost } from '../shared/component.js';
import type { TabsOwner } from '../tabs/tab-channel.js';
import { syncTabs } from '../tabs/tab-channel.js';

export { notifyOwner, TabElement };

/**
 * A tab of a `TabsElement` (a direct child of it): its content is its label (text, icons), its `value` names the
 * `TabPanelElement` it shows. No shadow root: the tab is the element itself (`role="tab"`), styled by its owner.
 * Whether it is selected and in the Tab order is the owner's business (`aria-selected`, `tabIndex`).
 */
class TabElement extends component({
  props: {
    value: {
      type: String,
      default: '',
      attr: { reflected: true },
    },
    disabled: {
      type: Boolean,
      default: false,
      attr: { reflected: true },
    },
  },
}) implements api.TabElement {
  readonly #host = createHost(this);

  constructor() {
    super();

    this.#host.addController({
      hostConnected: () => {
        this.setAttribute('role', 'tab');

        if (!this.hasAttribute('tabindex')) {
          this.tabIndex = -1;
        }
      },
      hostUpdate: () => {
        this.setAttribute('aria-disabled', String(this.disabled));
        notifyOwner(this);
      },
    });
  }

  /** Whether it is the owner's selected tab. */
  get selected(): boolean {
    return this.getAttribute('aria-selected') === 'true';
  }
}

// A tab's or a panel's change, told to its owner.
function notifyOwner(element: HTMLElement): void {
  const owner = element.parentElement;

  if (owner !== null && syncTabs in owner) {
    (owner as unknown as TabsOwner)[syncTabs]();
  }
}

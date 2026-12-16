import { component, createHost } from '../shared/component.js';
import type { TabsOwner } from './tab-channel.js';
import { syncTabs } from './tab-channel.js';

export { notifyOwner, TabElement };

/**
 * A tab of a `TabsElement` (a direct child of it): its content is its label (text, icons), its `value` names the
 * `TabPanelElement` it shows. No shadow root: the tab is the element itself (`role="tab"`), styled by its owner.
 * Whether it is selected and in the Tab order is the owner's business (`aria-selected`, `tabIndex`).
 */
class TabElement extends component({
  description: 'A tab of the tabs: its content is its label, its `value` names its panel. No shadow root.',
  props: {
    value: {
      type: String,
      default: '',
      attr: { reflected: true },
      description: 'The value that pairs it with its panel and that the owner\'s `value` names.',
    },
    disabled: {
      type: Boolean,
      default: false,
      attr: { reflected: true },
      description: 'Whether it cannot be chosen; the arrow keys skip it.',
    },
  },
  accessors: {
    selected: {
      type: Boolean,
      description: 'Whether it is the owner\'s selected tab (read only).',
    },
  },
  slots: {
    '': 'Its label: text, icons.',
  },
}) {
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

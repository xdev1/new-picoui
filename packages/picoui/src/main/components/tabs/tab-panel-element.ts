import { component, createHost } from '../shared/component.js';
import { notifyOwner } from './tab-element.js';

export { TabPanelElement };

/**
 * The content of a tab of a `TabsElement` (a direct child of it, in its slot `panel`, which it sets itself), paired
 * with its `TabElement` by the same `value`. No shadow root. Only the selected tab's panel shows; the others stay in
 * the DOM, `hidden`, so their content keeps its state (a form, a scroll position).
 */
class TabPanelElement extends component({
  description:
    'The content of a tab of the tabs, paired with its tab by the same `value`; hidden while its tab is not selected. No shadow root.',
  props: {
    value: {
      type: String,
      default: '',
      attr: { reflected: true },
      description: 'The value of its tab.',
    },
  },
  accessors: {
    active: {
      type: Boolean,
      description: 'Whether it is the selected tab\'s panel (read only).',
    },
  },
  slots: {
    '': 'Its content.',
  },
}) {
  readonly #host = createHost(this);

  constructor() {
    super();

    this.#host.addController({
      hostConnected: () => {
        this.setAttribute('role', 'tabpanel');
        this.slot = 'panel';

        if (!this.hasAttribute('tabindex')) {
          this.tabIndex = 0;
        }
      },
      hostUpdate: () => notifyOwner(this),
    });
  }

  /** Whether it is the selected tab's panel. */
  get active(): boolean {
    return !this.hidden;
  }
}

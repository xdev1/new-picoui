import type * as api from '../../api/elements/tab-panel/tab-panel-element.js';
import { component, createHost } from '../shared/component.js';
import { notifyOwner } from '../tab/tab-element.js';

export { TabPanelElement };

/**
 * The content of a tab of a `TabsElement` (a direct child of it, in its slot `panel`, which it sets itself), paired
 * with its `TabElement` by the same `value`. No shadow root. Only the selected tab's panel shows; the others stay in
 * the DOM, `hidden`, so their content keeps its state (a form, a scroll position).
 */
class TabPanelElement extends component({
  props: {
    value: {
      type: String,
      default: '',
      attr: { reflected: true },
    },
  },
}) implements api.TabPanelElement {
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

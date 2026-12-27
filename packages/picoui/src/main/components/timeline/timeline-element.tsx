/** @jsxRuntime classic */
/** @jsx h */
/** @jsxFrag Fragment */
import type * as api from '../../api/elements/timeline/timeline-element.js';
import { component, createHost } from '../shared/component.js';
import { themedStyles } from '../shared/stylesheet.js';
import type { VElement } from '../shared/vdom/types.js';
import { h } from '../shared/vdom/vdom.js';
import { syncEntries, syncEntry, type TimelineEntry, wideMarkers } from './item-channel.js';

export { TimelineElement };

const ICON_SELECTOR = ':scope > * > [slot="icon"]';

// Only a block: an entry (a slotted item element) draws its marker, its part of the line and its room below itself.
const timelineCss = /* css */ `
  :host {
    display: block;
    font-size: var(--ui-large-font-size);
    font-family: var(--ui-font-family);
  }

  :host([hidden]) {
    display: none;
  }

  .timeline {
    color: var(--ui-text-color);
  }
`;

/**
 * A timeline: what happened, entry by entry, each a marker on one line from top to bottom. Its entries are its item
 * elements (`TimelineItemElement`), in the order the app gives them. A list for assistive tech, named by `label`.
 *
 * The app registers it under a tag of its choice:
 * ```html
 * <app-timeline label="History">
 *   <app-timeline-item heading="Order shipped" time="Today, 2:30 PM"></app-timeline-item>
 * </app-timeline>
 * ```
 */
class TimelineElement extends component({
  props: {
    label: {
      type: String,
      default: '',
      attr: { reflected: true },
    },
  },
  styles: themedStyles(timelineCss),
}) implements api.TimelineElement {
  readonly #internals = this.attachInternals();

  constructor() {
    super();

    this.#internals.role = 'list';
    createHost(this, () => this.#render());
  }

  /** Whether one of the items has an icon. Internal: an item asks its timeline. */
  [wideMarkers](): boolean {
    return this.querySelector(ICON_SELECTOR) !== null;
  }

  /** Tells every item to look again. Internal: an item whose icon came or went calls it. */
  [syncEntries](): void {
    for (const child of this.children) {
      if (syncEntry in child) {
        (child as unknown as TimelineEntry)[syncEntry]();
      }
    }
  }

  #render(): VElement {
    this.#internals.ariaLabel = this.label === '' ? null : this.label;

    return (
      <div class="timeline" part="timeline">
        {/* Items came or went: whether one has an icon may have changed. */}
        <slot onslotchange={() => this[syncEntries]()} />
      </div>
    );
  }
}

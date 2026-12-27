/** @jsxRuntime classic */
/** @jsx h */
/** @jsxFrag Fragment */
import type * as api from '../../api/elements/timeline-item/timeline-item-element.js';
import type { TimelineTone } from '../../index.js';
import { successColor, warningColor } from '../shared/badge-styles.js';
import { component, createHost } from '../shared/component.js';
import { themedStyles } from '../shared/stylesheet.js';
import type { VElement } from '../shared/vdom/types.js';
import { h } from '../shared/vdom/vdom.js';
import { syncEntries, syncEntry, type TimelineOwner, wideMarkers } from '../timeline/item-channel.js';

export { TimelineItemElement };

const ICON_SELECTOR = ':scope > [slot="icon"]';

const timelineTones = ['neutral', 'info', 'success', 'warning', 'danger'] as const satisfies readonly TimelineTone[];

// Two columns: the rail (the marker, and below it the line to the next entry's marker) and the texts. The room
// between two entries is the texts' padding, so the line runs through it. The rail is as wide as a marker: a dot's,
// or an icon's in a timeline where an entry has one (`data-wide`), a dot then in the middle of that room.
// The heading's line is 1.3125em high (the theme's `fontSize` of 14px at a line height of 1.5): a dot is in its
// middle, and beside an icon's marker (1.75em) the texts start a bit lower, so the heading is in the marker's middle.
const timelineItemCss = /* css */ `
  :host {
    display: block;
    color: var(--ui-text-color);
    font-size: var(--ui-large-font-size);
    font-family: var(--ui-font-family);
  }

  :host([hidden]) {
    display: none;
  }

  .item {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    column-gap: 0.75em;
  }

  .rail {
    display: flex;
    flex-direction: column;
    align-items: center;
    width: 0.625em;
  }

  .marker-room {
    flex: none;
    display: flex;
    align-items: center;
    justify-content: center;
    height: 1.3125em;
  }

  .marker {
    display: flex;
    align-items: center;
    justify-content: center;
    box-sizing: border-box;
    width: 0.625em;
    height: 0.625em;
    border-radius: 50%;
    background: currentColor;
    color: var(--ui-accent-color);
  }

  .marker[data-tone='neutral'] {
    color: var(--ui-muted-text-color);
  }

  .marker[data-tone='success'] {
    color: ${successColor};
  }

  .marker[data-tone='warning'] {
    color: ${warningColor};
  }

  .marker[data-tone='danger'] {
    color: var(--ui-danger-color);
  }

  /* An icon's marker: a light tint of the tone's color, the icon in that color. */
  .marker[data-icon] {
    width: 1.75em;
    height: 1.75em;
    background: color-mix(in srgb, currentColor 14%, var(--ui-background-color));
  }

  /* An icon has the icons' size; anything else (a framework's icon in its wrapper, an avatar) brings its own. */
  ::slotted(*) {
    display: flex;
  }

  ::slotted(svg),
  ::slotted(img) {
    width: 1em;
    height: 1em;
  }

  .connector {
    flex: 1 1 auto;
    width: 2px;
    min-height: 0.5em;
    margin-block: 0.25em;
    border-radius: 1px;
    background: var(--ui-divider-color);
  }

  .item[data-wide] .rail {
    width: 1.75em;
  }

  .item[data-wide] .marker-room {
    height: 1.75em;
  }

  .item[data-wide] .texts {
    padding-block-start: 0.21875em;
  }

  .texts {
    min-width: 0;
    padding-block-end: 1em;
  }

  /* The last entry ends the line, and has no room below it. */
  :host(:last-child) .connector {
    display: none;
  }

  :host(:last-child) .texts {
    padding-block-end: 0;
  }

  .head {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    justify-content: space-between;
    column-gap: 0.75em;
  }

  .heading {
    min-width: 0;
    font-size: var(--ui-font-size);
    font-weight: 600;
    line-height: 1.5;
    overflow-wrap: anywhere;
  }

  .time {
    color: var(--ui-muted-text-color);
    font-size: var(--ui-small-font-size);
    line-height: 1.5;
    white-space: nowrap;
  }

  .body {
    font-size: var(--ui-font-size);
    line-height: 1.5;
    overflow-wrap: anywhere;
  }

  @media (forced-colors: active) {
    .marker[data-icon] {
      border: 1px solid CanvasText;
    }

    .connector {
      background: CanvasText;
    }
  }
`;

/**
 * An entry of a timeline, as its direct child: a marker on the timeline's line (a dot, or what the slot `icon`
 * has), its `heading`, when it was (`time`) and, as its content, anything more. A list item for assistive tech.
 *
 * The app registers it under a tag of its choice:
 * ```html
 * <app-timeline-item heading="Order shipped" time="Today, 2:30 PM">Handed to the carrier.</app-timeline-item>
 * ```
 */
class TimelineItemElement extends component({
  props: {
    heading: {
      type: String,
      default: '',
      attr: { reflected: true },
    },
    time: {
      type: String,
      default: '',
      attr: { reflected: true },
    },
    tone: {
      type: String,
      default: 'neutral' as TimelineTone,
      check: (value) => timelineTones.includes(value),
      attr: { reflected: true },
    },
  },
  styles: themedStyles(timelineItemCss),
}) implements api.TimelineItemElement {
  readonly #host = createHost(this, () => this.#render());

  constructor() {
    super();

    this.attachInternals().role = 'listitem';

    // In a timeline, or in another one: the marker's room is the timeline's.
    this.#host.addController({ hostConnected: () => this.#host.requestUpdate() });
  }

  // The icon came or went: the timeline tells every entry, this one too.
  readonly #iconChanged = (): void => {
    this.#host.requestUpdate();
    this.#timeline()?.[syncEntries]();
  };

  /** Renders again. Internal: the timeline calls it when the markers' room may have changed. */
  [syncEntry](): void {
    this.#host.requestUpdate();
  }

  #timeline(): TimelineOwner | undefined {
    const parent = this.parentElement;

    return parent !== null && wideMarkers in parent ? (parent as unknown as TimelineOwner) : undefined;
  }

  #render(): VElement {
    const { heading, time, tone } = this;
    const icon = this.querySelector(ICON_SELECTOR) !== null;
    const wide = this.#timeline()?.[wideMarkers]() ?? icon;

    return (
      <div class="item" data-wide={wide ? '' : undefined}>
        <div class="rail">
          <span class="marker-room">
            <span class="marker" part="marker" data-tone={tone} data-icon={icon ? '' : undefined} aria-hidden="true">
              <slot name="icon" onslotchange={this.#iconChanged} />
            </span>
          </span>
          <span class="connector" part="connector" />
        </div>
        <div class="texts">
          {(heading !== '' || time !== '') && (
            <div class="head">
              <span class="heading" part="heading">{heading}</span>
              {time !== '' && <span class="time" part="time">{time}</span>}
            </div>
          )}
          <div class="body" part="body">
            <slot />
          </div>
        </div>
      </div>
    );
  }
}

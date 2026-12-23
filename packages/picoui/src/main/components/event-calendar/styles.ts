import { dotsIcon, svgUrl } from '../nav-tree/styles.js';
import { themedStyles } from '../shared/stylesheet.js';

export { AXIS_WIDTH, COLUMN_WIDTH, eventCalendarStyles, HOUR_HEIGHT, LANE_HEIGHT, NUMBER_HEIGHT };

// The sizes (in em) the render or a measuring needs too: an hour of the day, a line of bars, the line of a day's
// number, the hours' axis, and a day's least width beside it.
const HOUR_HEIGHT = 3;
const LANE_HEIGHT = 1.5;
const NUMBER_HEIGHT = 2;
const AXIS_WIDTH = 4;
const COLUMN_WIDTH = 5.5;

// Tabler's `chevron-left`, `chevron-right` and `chevron-down` (MIT).
const previousIcon = svgUrl(`<path d='M15 6l-6 6l6 6'/>`, '2');
const nextIcon = svgUrl(`<path d='M9 6l6 6l-6 6'/>`, '2');
const downIcon = svgUrl(`<path d='M6 9l6 6l6-6'/>`, '2');

// The calendar fills its host: 45em high, or as high as the app says. An event has its color as its `color`, which
// its ground, its bar and its dot take (`currentColor`); its texts have the theme's. The toolbar follows the
// calendar's own width (a container query).
const eventCalendarStyles = themedStyles(/* css */ `
  :host {
    display: block;
    height: 45em;
    min-width: 0;
    color: var(--ui-text-color);
    font-size: var(--ui-large-font-size);
    font-family: var(--ui-font-family);
  }

  :host([hidden]) {
    display: none;
  }

  *,
  *::before,
  *::after {
    box-sizing: border-box;
  }

  button {
    margin: 0;
    padding: 0;
    border: none;
    background: none;
    color: inherit;
    font: inherit;
    text-align: start;
    cursor: pointer;
  }

  :focus {
    outline: none;
  }

  :focus-visible {
    outline: 2px solid var(--ui-accent-color);
    outline-offset: -2px;
  }

  .calendar {
    display: flex;
    flex-direction: column;
    gap: 0.75em;
    height: 100%;
    container: event-calendar / inline-size;
    -webkit-user-select: none;
    user-select: none;
  }

  /* Read, not seen. */
  .status {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  /* --- The toolbar --- */

  .toolbar {
    display: flex;
    flex: none;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.5em;
  }

  .steps {
    display: flex;
  }

  .step-icon,
  .title-icon {
    display: block;
    width: 1.25em;
    height: 1.25em;
    background: currentColor;
    mask: ${nextIcon} center / contain no-repeat;
  }

  .step-icon[data-step='previous'] {
    mask-image: ${previousIcon};
  }

  .step-icon:dir(rtl) {
    scale: -1 1;
  }

  .title {
    display: inline-flex;
    align-items: center;
    gap: 0.25em;
    font-size: var(--ui-large-font-size);
    font-weight: 600;
    white-space: nowrap;
  }

  .title-icon {
    width: 1em;
    height: 1em;
    background: var(--ui-muted-text-color);
    mask-image: ${downIcon};
  }

  /* As wide as one sheet of the date picker, whose text has this size. */
  .picker {
    width: 17.5em;
    font-size: var(--ui-font-size);
  }

  .end {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.5em;
    margin-inline-start: auto;
  }

  .views::part(label) {
    display: none;
  }

  .views-menu {
    display: none;
  }

  @container event-calendar (max-width: 44em) {
    .views {
      display: none;
    }

    .views-menu {
      display: inline-block;
    }
  }

  .failure {
    display: flex;
    flex: none;
    align-items: center;
    gap: 0.75em;
    color: var(--ui-danger-color);
    font-size: var(--ui-font-size);
  }

  /* --- The frame around every view --- */

  .body {
    position: relative;
    flex: 1;
    min-height: 0;
    border: 1px solid var(--ui-divider-color);
    border-radius: var(--ui-popup-border-radius);
    background: var(--ui-background-color);
    overflow: hidden;
  }

  /* Only for a load that takes a while. */
  .loading {
    position: absolute;
    inset: 0 0 auto;
    z-index: 5;
    height: 2px;
    background: linear-gradient(90deg, transparent, var(--ui-accent-color), transparent) 0 0 / 40% 100% no-repeat;
    opacity: 0;
    animation: event-calendar-appear 1ms 300ms forwards, event-calendar-load 1.2s linear infinite;
  }

  @keyframes event-calendar-appear {
    to {
      opacity: 1;
    }
  }

  @keyframes event-calendar-load {
    from {
      background-position: -60% 0;
    }

    to {
      background-position: 160% 0;
    }
  }

  .scroller {
    height: 100%;
    overflow: auto;
    overscroll-behavior: none;
  }

  .heads,
  .cells,
  .lanes {
    display: grid;
  }

  .head {
    padding: 0.5em 0.25em;
    overflow: hidden;
    color: var(--ui-muted-text-color);
    font-size: var(--ui-small-font-size);
    text-align: center;
    white-space: nowrap;
  }

  /* --- An event --- */

  .event {
    position: relative;
    display: flex;
    min-width: 0;
    color: var(--ui-accent-color);
    pointer-events: auto;
  }

  .event-title,
  .event-time,
  .event-description {
    color: var(--ui-text-color);
  }

  .event-time,
  .event-description {
    opacity: 0.75;
  }

  .event-icon {
    flex: none;
    width: 1.1em;
    height: 1.1em;
  }

  .event-dot {
    flex: none;
    width: 0.55em;
    height: 0.55em;
    border-radius: 50%;
    background: currentColor;
  }

  .event[data-editable] {
    cursor: grab;
  }

  .event[data-dragged] {
    z-index: 4;
    box-shadow: var(--ui-popup-box-shadow);
    cursor: grabbing;
  }

  .calendar[data-dragging],
  .calendar[data-dragging] * {
    cursor: grabbing;
  }

  /* --- A line of bars: the month's weeks and the row of whole days --- */

  .lanes {
    position: relative;
    grid-auto-rows: ${LANE_HEIGHT}em;
    pointer-events: none;
  }

  .bar {
    align-items: center;
    gap: 0.35em;
    height: 1.55em;
    margin-inline: 0.25em;
    padding-inline: 0.4em;
    border-radius: var(--ui-border-radius);
    font-size: var(--ui-small-font-size);
    line-height: 1.55;
    white-space: nowrap;
  }

  .bar[data-filled] {
    background: color-mix(in srgb, currentColor 18%, var(--ui-background-color));
    box-shadow: inset 3px 0 currentColor;
    padding-inline-start: 0.6em;
  }

  .bar[data-filled]:dir(rtl) {
    box-shadow: inset -3px 0 currentColor;
  }

  .bar:hover,
  .bar[data-selected],
  .bar[data-dragged] {
    background: color-mix(in srgb, currentColor 28%, var(--ui-background-color));
  }

  .bar[data-before] {
    margin-inline-start: 0;
    border-start-start-radius: 0;
    border-end-start-radius: 0;
    box-shadow: none;
  }

  .bar[data-after] {
    margin-inline-end: 0;
    border-start-end-radius: 0;
    border-end-end-radius: 0;
  }

  .bar .event-title {
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .bar .event-time {
    flex: none;
  }

  .bar .resize {
    position: absolute;
    inset-block: 0;
    inset-inline-end: 0;
    width: 0.5em;
    cursor: ew-resize;
  }

  .more {
    margin-inline: 0.25em;
    padding-inline: 0.4em;
    border-radius: var(--ui-border-radius);
    color: var(--ui-muted-text-color);
    font-size: var(--ui-small-font-size);
    font-weight: 600;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
    pointer-events: auto;
  }

  .more:hover {
    background: var(--ui-hover-background-color);
    color: var(--ui-text-color);
  }

  /* --- The month --- */

  .month {
    display: flex;
    flex-direction: column;
    height: 100%;
  }

  .month .heads {
    flex: none;
  }

  .weeks {
    display: flex;
    flex: 1;
    flex-direction: column;
    min-height: 0;
    overflow: auto;
    overscroll-behavior: none;
  }

  .week {
    position: relative;
    display: flex;
    flex: 1 0 5.75em;
    border-top: 1px solid var(--ui-divider-color);
  }

  .week-number {
    flex: none;
    width: 2.5em;
    padding-top: 0.5em;
    color: var(--ui-muted-text-color);
    font-size: var(--ui-small-font-size);
    text-align: center;
  }

  .days {
    position: relative;
    flex: 1;
    min-width: 0;
  }

  .cells {
    position: absolute;
    inset: 0;
  }

  .cell {
    position: relative;
    display: flex;
    align-items: start;
    justify-content: space-between;
    min-width: 0;
    padding: 0.2em 0.25em;
    border-inline-start: 1px solid var(--ui-divider-color);
  }

  .cell:first-child {
    border-inline-start: none;
  }

  .month[data-numbers] .cell:first-child {
    border-inline-start: 1px solid var(--ui-divider-color);
  }

  .month .lanes {
    padding-top: ${NUMBER_HEIGHT}em;
  }

  .day-number {
    flex: none;
    order: 1;
    min-width: 1.9em;
    margin-inline-start: auto;
    padding-inline: 0.4em;
    border-radius: 1em;
    font-size: var(--ui-font-size);
    line-height: 1.9;
    text-align: center;
  }

  [data-open-day] {
    cursor: pointer;
  }

  .day-number[data-open-day]:hover {
    background: var(--ui-hover-background-color);
  }

  .cell[data-outside] .day-number {
    color: var(--ui-muted-text-color);
    opacity: 0.7;
  }

  [data-today] > .day-number,
  .day-number[data-open-day][data-today]:hover {
    background: var(--ui-accent-color);
    color: var(--ui-accent-text-color);
    font-weight: 600;
    opacity: 1;
  }

  [data-weekend] {
    background-color: var(--ui-highlight-background-color);
  }

  /* A background event: a tint of its color, and its title. */
  .ground {
    position: absolute;
    inset: 0;
    color: var(--ui-accent-color);
    pointer-events: none;
  }

  .ground::before {
    position: absolute;
    inset: 0;
    background: currentColor;
    opacity: 0.12;
    content: '';
  }

  .ground-title {
    position: relative;
    display: block;
    padding: 0.4em 0.5em;
    overflow: hidden;
    color: var(--ui-text-color);
    font-size: var(--ui-small-font-size);
    opacity: 0.75;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  .cell .ground-title {
    margin-inline-end: 2.5em;
  }

  /* --- The week and the day --- */

  /* The hours fill the height there is; else they scroll. */
  .time {
    display: flex;
    flex-direction: column;
    min-height: 100%;
  }

  .top {
    position: sticky;
    top: 0;
    z-index: 3;
    border-bottom: 1px solid var(--ui-divider-color);
    background: var(--ui-background-color);
  }

  .row {
    display: flex;
  }

  .axis {
    position: sticky;
    inset-inline-start: 0;
    z-index: 2;
    flex: none;
    width: ${AXIS_WIDTH}em;
    background: var(--ui-background-color);
    color: var(--ui-muted-text-color);
  }

  .axis-text {
    display: block;
    padding: 0.55em 0.5em;
    font-size: var(--ui-small-font-size);
    text-align: end;
  }

  .row > .heads,
  .row > .days {
    flex: 1;
    min-width: 0;
  }

  .top .head {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 0.35em;
    padding-block: 0.35em;
    border-radius: 0;
  }

  .top .day-number {
    order: 0;
    margin: 0;
    font-weight: 600;
  }

  .top .head:not([data-today]) .day-number {
    color: var(--ui-text-color);
  }

  .top .days {
    min-height: 1.9em;
  }

  .top .lanes {
    padding-block: 0.2em;
  }

  .hours {
    position: relative;
    display: flex;
    flex: 1 0 auto;
  }

  .hours .axis-text {
    position: absolute;
    inset-inline: 0;
    padding-block: 0;
    line-height: 1;
    translate: 0 -50%;
  }

  .columns {
    position: relative;
    display: grid;
    flex: 1;
    min-width: 0;
  }

  .column {
    position: relative;
    min-width: 0;
    border-inline-start: 1px solid var(--ui-divider-color);
  }

  /* The lines of the hours, a lighter one for the half: over the columns' grounds, under the events. */
  .lines {
    position: absolute;
    inset: 0;
    display: flex;
    flex-direction: column;
    pointer-events: none;
  }

  .line {
    position: relative;
    flex: 1;
    border-top: 1px solid var(--ui-divider-color);
  }

  .line:first-child {
    border-top-color: transparent;
  }

  .line::after {
    position: absolute;
    inset: 50% 0 auto;
    border-top: 1px dotted var(--ui-divider-color);
    content: '';
  }

  .block {
    position: absolute;
    z-index: 1;
    flex-direction: column;
    min-height: 1.3em;
    padding: 0.2em 0.4em 0.2em 0.6em;
    border: 1px solid var(--ui-background-color);
    border-radius: var(--ui-border-radius);
    background: color-mix(in srgb, currentColor 18%, var(--ui-background-color));
    background-clip: padding-box;
    box-shadow: inset 3px 0 currentColor;
    font-size: var(--ui-small-font-size);
    line-height: 1.35;
    overflow: hidden;
  }

  .block:dir(rtl) {
    box-shadow: inset -3px 0 currentColor;
  }

  .block:hover,
  .block[data-selected],
  .block[data-dragged] {
    background-color: color-mix(in srgb, currentColor 28%, var(--ui-background-color));
  }

  .block[data-short] {
    flex-direction: row;
    gap: 0.5em;
    padding-block: 0;
    white-space: nowrap;
  }

  .block .event-title {
    display: flex;
    gap: 0.35em;
    font-weight: 600;
  }

  .block .resize {
    position: absolute;
    inset: auto 0 0;
    height: 0.5em;
    cursor: ns-resize;
  }

  .now {
    position: absolute;
    inset-inline: 0;
    z-index: 2;
    border-top: 2px solid var(--ui-danger-color);
    pointer-events: none;
    translate: 0 -1px;
  }

  .now::before {
    position: absolute;
    inset-block-start: -0.35em;
    inset-inline-start: -0.3em;
    width: 0.6em;
    height: 0.6em;
    border-radius: 50%;
    background: var(--ui-danger-color);
    content: '';
  }

  /* The keyboard's place in the day: seen only with its focus. */
  .cursor {
    position: absolute;
    inset-inline: 1px;
    border-radius: var(--ui-border-radius);
    pointer-events: none;
  }

  .cursor:focus-visible {
    background: color-mix(in srgb, var(--ui-accent-color) 12%, transparent);
  }

  /* --- The list, also of a day's events that did not fit --- */

  .list {
    padding-block-end: 0.5em;
  }

  .list-heading {
    position: sticky;
    top: 0;
    z-index: 1;
    display: flex;
    gap: 0.75em;
    padding: 0.5em 0.85em;
    border-block: 1px solid var(--ui-divider-color);
    background: var(--ui-highlight-background-color);
    font-size: var(--ui-font-size);
    font-weight: 600;
  }

  .list-day:first-child .list-heading {
    border-top: none;
  }

  .list-day[data-today] .list-heading {
    color: var(--ui-accent-color);
  }

  .list-note {
    color: var(--ui-muted-text-color);
    font-weight: normal;
  }

  .entry {
    align-items: baseline;
    gap: 0.75em;
    width: 100%;
    padding: 0.5em 0.85em;
    font-size: var(--ui-font-size);
  }

  .entry:hover,
  .entry[data-selected] {
    background: var(--ui-hover-background-color);
  }

  .entry .event-time {
    flex: none;
    width: 10.5em;
  }

  .entry .event-text {
    display: flex;
    flex-direction: column;
    min-width: 0;
  }

  .entry .event-description {
    font-size: var(--ui-small-font-size);
  }

  @container event-calendar (max-width: 30em) {
    .entry .event-time {
      width: 5.5em;
    }

    .bar .event-time {
      display: none;
    }

    .bar {
      margin-inline: 1px;
      padding-inline: 0.2em;
    }
  }

  .empty {
    display: grid;
    place-items: center;
    height: 100%;
    color: var(--ui-muted-text-color);
    font-size: var(--ui-font-size);
  }

  /* --- The popovers: an event's details, a day's events --- */

  .popup {
    position: fixed;
    position-area: inline-end span-block-end;
    position-try-fallbacks: flip-inline, flip-block, flip-inline flip-block, block-end span-inline-end,
      block-start span-inline-end, block-end, block-start;
    position-visibility: anchors-visible;
    inset: auto;
    width: max-content;
    min-width: 14em;
    max-width: min(22em, calc(100vw - 1em));
    max-height: calc(100dvh - 1em);
    margin: 0.25em;
    padding: 1em;
    border: 1px solid var(--ui-divider-color);
    border-radius: var(--ui-popup-border-radius);
    background: var(--ui-background-color);
    color: var(--ui-text-color);
    box-shadow: var(--ui-popup-box-shadow);
    overflow: auto;
    overscroll-behavior: none;
    -webkit-user-select: text;
    user-select: text;
  }

  .details-title {
    display: flex;
    align-items: baseline;
    gap: 0.5em;
    font-weight: 600;
    overflow-wrap: anywhere;
  }

  .details-dot {
    display: flex;
    flex: none;
    color: var(--ui-accent-color);
  }

  .details-when,
  .details-description {
    margin-top: 0.35em;
    color: var(--ui-muted-text-color);
    font-size: var(--ui-font-size);
    white-space: pre-line;
  }

  .details-description {
    color: var(--ui-text-color);
  }

  /* The slot is the row; its room only with content. */
  .details-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5em;
  }

  .details-actions[data-filled] {
    margin-top: 1em;
  }

  /* The event's menu, in the corner beside the title. */
  .details[data-menu] {
    padding-inline-end: 3.25em;
  }

  .details-menu {
    position: absolute;
    inset-block-start: 0.6em;
    inset-inline-end: 0.6em;
  }

  .dots {
    display: block;
    width: 1.25em;
    height: 1.25em;
    background: currentColor;
    mask: ${dotsIcon} center / contain no-repeat;
  }

  .day-popup {
    padding: 0 0 0.35em;
  }

  .day-popup .list-heading {
    border-top: none;
    background: var(--ui-background-color);
  }

  .day-popup .entry .event-time {
    width: auto;
    min-width: 4.5em;
  }

  @media (prefers-reduced-motion: reduce) {
    .loading {
      animation: event-calendar-appear 1ms 300ms forwards;
      background-size: 100% 100%;
    }
  }
`);

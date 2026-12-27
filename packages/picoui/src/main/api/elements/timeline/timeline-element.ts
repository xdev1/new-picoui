export type { TimelineElement };

/**
 * What happened, entry by entry, each a marker on one line from top to bottom: a record's history,
 * the steps of an order, an activity feed. Its entries are its item elements, in the order the app
 * gives them. Only a display.
 *
 * @tagname ui-timeline
 * @slot - The entries: timeline item elements.
 * @csspart timeline - The box around the entries.
 */
declare class TimelineElement extends HTMLElement {
  /**
   * The timeline's name for assistive tech, e.g. "History".
   *
   * @default ''
   * @attr label
   * @reflect
   */
  label: string;
}

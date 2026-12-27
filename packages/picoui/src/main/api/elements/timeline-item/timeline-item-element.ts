import type { BadgeTone } from '../badge/badge-element.js';

export type { TimelineItemElement, TimelineTone };

/**
 * An entry of a timeline, its direct child: a marker on the timeline's line, and beside it a
 * heading, when it was, and any content.
 *
 * @tagname ui-timeline-item
 * @slot - The entry's content, below its heading: a text, or anything else.
 * @slot icon - What the marker shows, in a larger marker: an icon, a small avatar.
 * @csspart marker - The marker on the line.
 * @csspart connector - The line from the marker to the next entry's.
 * @csspart heading - The heading.
 * @csspart time - The text of when it was.
 * @csspart body - The box around the content.
 */
declare class TimelineItemElement extends HTMLElement {
  /**
   * What happened, in a few words.
   *
   * @default ''
   * @attr heading
   * @reflect
   */
  heading: string;

  /**
   * When it was, as the app writes it ("Today, 2:30 PM", "3 days ago"): a muted text at the end of
   * the heading's line.
   *
   * @default ''
   * @attr time
   * @reflect
   */
  time: string;

  /**
   * What the marker's color says.
   *
   * @default 'neutral'
   * @attr tone
   * @reflect
   */
  tone: TimelineTone;
}

/**
 * The color of a timeline entry's marker, by what it says: the badge's tones, `neutral` by default.
 */
type TimelineTone = BadgeTone;

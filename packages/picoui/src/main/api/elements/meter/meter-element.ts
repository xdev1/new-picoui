import type { BadgeTone } from '../badge/badge-element.js';

export type { MeterElement, MeterTone };

/**
 * A bar that shows how much of something is used or reached: the hours of a budget, the disk
 * space, a target. Optionally with a label and the value as a text above it. Not for the progress
 * of a task that runs.
 *
 * @tagname ui-meter
 * @csspart label - The label above the bar, at its start.
 * @csspart value - The value's text above the bar, at its end.
 * @csspart track - The whole bar.
 * @csspart fill - The filled part of the bar.
 */
declare class MeterElement extends HTMLElement {
  /**
   * How much it is, from 0 on. One above `max` fills the bar.
   *
   * @default 0
   * @attr value
   * @reflect
   */
  value: number;

  /**
   * The value of a full bar, above 0.
   *
   * @default 100
   * @attr max
   * @reflect
   */
  max: number;

  /**
   * What it measures: a text above the bar, and its name for assistive tech. Without one the
   * element needs an `aria-label`.
   *
   * @default ''
   * @attr label
   * @reflect
   */
  label: string;

  /**
   * The value as a text above the bar, e.g. "118 of 160 h"; assistive tech reads it too. Without
   * one no text shows, and assistive tech reads the percentage.
   *
   * @default ''
   * @attr value-text
   * @reflect
   */
  valueText: string;

  /**
   * What the bar's color says. The app decides when it changes, e.g. to `danger` over a budget.
   *
   * @default 'info'
   * @attr tone
   * @reflect
   */
  tone: MeterTone;

  /**
   * The bar's color as any CSS color, in place of the tone's: for a category, e.g. a project.
   *
   * @default ''
   * @attr color
   * @reflect
   */
  color: string;
}

/**
 * The color of a meter's bar, by what it says: the badge's tones, `info` (the accent) by default.
 */
type MeterTone = BadgeTone;

import type { BadgeTone } from '../badge/badge-element.js';

export type { SparklineAppearance, SparklineCurve, SparklineElement, SparklineTone };

/**
 * A small line chart without axes, texts or a scale: how a number went, beside that number, in a
 * text, a tile or a table's cell. It shows a shape, never exact values. Only a display.
 *
 * As markup its values are the attribute `values`, numbers separated by spaces or commas
 * (`values="3 5 4 8"`), which counts while the property `values` is empty.
 *
 * @tagname ui-sparkline
 * @csspart sparkline - The drawing.
 * @csspart line - The line.
 * @csspart fill - The area below the line; not with the appearance `line`.
 */
declare class SparklineElement extends HTMLElement {
  /**
   * The numbers, from the oldest to the newest, at equal distances. The lowest is at the bottom,
   * the highest at the top. Without any nothing is drawn; a single one is a level line.
   *
   * @default []
   */
  values: readonly number[];

  /**
   * How it is drawn.
   *
   * @default 'line'
   * @attr appearance
   * @reflect
   */
  appearance: SparklineAppearance;

  /**
   * How the line gets from a value to the next.
   *
   * @default 'linear'
   * @attr curve
   * @reflect
   */
  curve: SparklineCurve;

  /**
   * What the color says. The app decides: a line that rises is good for a revenue and bad for
   * errors.
   *
   * @default 'info'
   * @attr tone
   * @reflect
   */
  tone: SparklineTone;

  /**
   * What it shows, in words, for assistive tech, e.g. "Revenue, rising for six months". Without
   * one it is hidden from them, for one beside its number as a text.
   *
   * @default ''
   * @attr label
   * @reflect
   */
  label: string;
}

/**
 * How a sparkline is drawn: `line` only the line, `filled` with the area below it in a light tint,
 * `gradient` with that area fading out downwards.
 */
type SparklineAppearance = 'line' | 'filled' | 'gradient';

/**
 * How a sparkline's line gets from a value to the next: `linear` straight, `smooth` in a curve that
 * never goes above or below its values, `step` level until the next value.
 */
type SparklineCurve = 'linear' | 'smooth' | 'step';

/**
 * The color of a sparkline, by what it says: the badge's tones, `info` (the accent) by default.
 */
type SparklineTone = BadgeTone;

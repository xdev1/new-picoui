export type { StatusViewElement, StatusViewKind, StatusViewLayout };

/**
 * Why there is nothing (else) to show, inline in a page or as a screen of its own: an empty list,
 * no results, not found, no access, an expired session, maintenance, an error.
 *
 * @tagname ui-status-view
 * @slot - The app's extras, below the message (e.g. an error id).
 * @slot icon - In place of the kind's icon (an SVG in `currentColor`, drawn in the accent).
 * @slot logo - With the brand (only with `headline`), in place of the default logo.
 * @slot footer - Below a line, centered.
 * @slot hint - A small note at the end; below the card on a screen.
 * @csspart action - The button.
 * @fires {Event} action - Its button was clicked.
 */
declare class StatusViewElement extends HTMLElement {
  /**
   * `inline`: inside a page, without a background of its own; `screen`: a card on a screen of its
   * own, filling its container (the app gives the height).
   *
   * @default 'inline'
   * @attr layout
   * @reflect
   */
  layout: StatusViewLayout;

  /**
   * A preset: its icon, its heading and its message; `default`: none, only what the app gives.
   *
   * @default 'default'
   * @attr kind
   * @reflect
   */
  kind: StatusViewKind;

  /**
   * The brand: the app's name above the status, with `subheadline` and the slot `logo`; `''`: none.
   *
   * @default ''
   * @attr headline
   * @reflect
   */
  headline: string;

  /**
   * The line below the app's name (only with `headline`).
   *
   * @default ''
   * @attr subheadline
   * @reflect
   */
  subheadline: string;

  /**
   * In place of the kind's heading; `''`: the kind's.
   *
   * @default ''
   * @attr heading
   * @reflect
   */
  heading: string;

  /**
   * In place of the kind's message; `''`: the kind's.
   *
   * @default ''
   * @attr message
   * @reflect
   */
  message: string;

  /**
   * The button below the message (e.g. "Back to start"); `''`: none.
   *
   * @default ''
   * @attr action-label
   * @reflect
   */
  actionLabel: string;
}

/**
 * A preset of the status view: its icon, its heading and its message. `default`: none (only what
 * the app gives).
 */
type StatusViewKind =
  | 'default'
  | 'empty'
  | 'no-results'
  | 'not-found'
  | 'forbidden'
  | 'expired'
  | 'maintenance'
  | 'error';

/**
 * How the status view is laid out: `inline` inside a page (the page's background); `screen` a card
 * on a screen of its own, filling its container.
 */
type StatusViewLayout = 'inline' | 'screen';

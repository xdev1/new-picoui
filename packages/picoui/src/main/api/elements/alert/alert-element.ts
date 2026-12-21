export type { AlertElement, AlertTone };

/**
 * A message in the page's flow, in the color and with the icon of its tone: something the user
 * should know about what is shown. As a banner, a strip across its container, e.g. above an app's
 * navigation.
 *
 * @tagname ui-alert
 * @slot - The message: a text, links.
 * @slot actions - At the end of the alert, e.g. a small button.
 * @fires {Event} close - The user clicked its close button; cancelable: canceled, the alert stays.
 * @csspart alert - The box with its frame.
 * @csspart icon - The tone's icon.
 * @csspart heading - The heading's text.
 * @csspart content - The box around the message.
 * @csspart close - The close button.
 */
declare class AlertElement extends HTMLElement {
  /**
   * What the alert says: its color, its icon, and how assistive tech announces it.
   *
   * @default 'info'
   * @attr tone
   * @reflect
   */
  tone: AlertTone;

  /**
   * A short heading above the message; `''`: none.
   *
   * @default ''
   * @attr heading
   * @reflect
   */
  heading: string;

  /**
   * A strip across its container, without a frame around it and without round corners, only a
   * line below it: for a message of the whole page or app.
   *
   * @default false
   * @attr banner
   * @reflect
   */
  banner: boolean;

  /**
   * A close button at its end: a click fires `close` and, unless that is canceled, hides the alert
   * (its `hidden`).
   *
   * @default false
   * @attr closable
   * @reflect
   */
  closable: boolean;
}

/**
 * What an alert says, and so its color and its icon: `info` (the default) the accent, `danger` the
 * danger color, `success` and `warning` the design language's status colors.
 */
type AlertTone = 'info' | 'success' | 'warning' | 'danger';

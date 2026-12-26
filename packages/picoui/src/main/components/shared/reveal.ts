export { focusRevealed, REVEAL_REQUEST };

/**
 * The event by which an element asks the containers around it to show it: one that hides a part of its content (the
 * tabs: the panels that are not selected) listens to it and shows the part the event comes from. Bubbling and
 * composed, so it crosses shadow roots; internal: no entry exports it.
 */
const REVEAL_REQUEST = 'ui-reveal-request';

/**
 * Focuses an element that may be in a part of the page that is not shown (a field in a tab that is not selected):
 * asks the containers around it to show it first, as a hidden element takes no focus. For the field a form sends
 * the user to: its first invalid one.
 */
function focusRevealed(element: HTMLElement): void {
  element.dispatchEvent(new Event(REVEAL_REQUEST, { bubbles: true, composed: true }));
  element.focus();
}

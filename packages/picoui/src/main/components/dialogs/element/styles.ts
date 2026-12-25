// -------------------------------------------------------------------
// # Styles & timing
// -------------------------------------------------------------------

import type { Theme } from '../../../api/common/theme.js';
import { themedStyleSheet } from '../../shared/stylesheet.js';

export {
  BUTTON_SPINNER_DELAY_MS,
  COPIED_SHOW_MS,
  DETAILS_TOGGLE_ANIM_MS,
  dialogStyleSheet,
  QUESTION_MORPH_ANIM_MS,
  REJECT_MESSAGE_ANIM_MS,
  SPINNER_DIALOG_DELAY_MS,
  SPINNER_DROP_ANIM_MS,
  SPINNER_SWAP_OUT_MS,
  SWAP_OUT_MS,
};

// Duration of the note's appear and collapse animation (see #animateNoteHeight in element.ts).
const REJECT_MESSAGE_ANIM_MS = 450;

// Duration of the details' opening and closing (see #toggleDetails in element.ts).
const DETAILS_TOGGLE_ANIM_MS = 300;

// How long the bar of a progress dialog takes to move to a new value.
const PROGRESS_ANIM_MS = 300;

// How long the details' copy button says "Copied" after a copy.
const COPIED_SHOW_MS = 2000;

// Duration of the change between the form and a question in its place (FormAttempt.ask):
// the box takes its new size at once, its content is gone for a moment (the first 30%) and
// then fades in: like a fade out and in, without delaying the change (see #morphQuestion in
// element.ts).
const QUESTION_MORPH_ANIM_MS = 300;

// Duration of the spinner placeholder's drop-in animation (the entrance of the placeholder, see element.ts).
const SPINNER_DROP_ANIM_MS = 500;

// Duration of the quick fade-out when swapping one on-screen dialog for the next within
// a scope (the backdrop stays up; only the box content changes, then grows back in).
const SWAP_OUT_MS = 140;

// Fade-out for the spinner placeholder when the real dialog is ready. Longer than
// SWAP_OUT_MS: the placeholder is a small circle handing off to a much larger box, and a
// swap that quick reads as a cut rather than a dissolve.
const SPINNER_SWAP_OUT_MS = 300;

// If nothing opens within this delay, a round spinner dialog is shown as a placeholder.
const SPINNER_DIALOG_DELAY_MS = 300;

// Delay before an action button's inline spinner appears once its handler is running.
const BUTTON_SPINNER_DELAY_MS = 150;

// The dialogs' parts, in the package's dialog (`.shell`, see element.ts): what the dialog itself has (its surface,
// the drawer, the widths, maximized, the header's buttons) is in its own stylesheet; this one has the parts the
// controller puts into its slots, and the look a dialog type gives the dialog's parts (`::part()`). A rule on a part
// wins over the dialog's own, so the geometry of a type names when it applies: a centered dialog of the default
// width, not maximized.
const dialogCss = /* css */ `
  :host {
    display: contents;
  }

  /* Form dialogs get a bit more room, so labelled fields aren't cramped. */
  :host([data-dialog-type="form"][data-surface="dialog"][data-width="default"]:not([data-maximized])) .shell::part(dialog) {
    min-width: min(calc(100dvw - 4em), 26em);
  }

  /* A progress dialog: a bit wider, so its bar is no stub. */
  :host([data-dialog-type="progress"][data-surface="dialog"][data-width="default"]:not([data-maximized])) .shell::part(dialog) {
    min-width: min(calc(100dvw - 4em), 26em);
  }

  /* With details (technical text: a response, a stack trace): wider, so their lines break less. */
  :host([data-details][data-surface="dialog"][data-width="default"]:not([data-maximized])) .shell::part(dialog) {
    min-width: min(calc(100dvw - 4em), 28em);
  }

  /* A dialog as wide as its buttons leaves no room between a link button and the others: a bit wider, so four
     buttons and that distance fit. */
  :host([data-link-buttons][data-surface="dialog"][data-width="default"]:not([data-maximized])) .shell::part(dialog) {
    max-width: min(calc(100dvw - 4em), 29em);
  }

  /* A question in place of the content: the dialog is only as wide as the question needs, not the form's floor. */
  :host([data-asking]:not([data-surface="drawer"])) .shell::part(dialog) {
    width: fit-content;
    min-width: 0;
  }

  /* The morph between the form and a question (data-morphing, see #morphQuestion in element.ts): no scrollbars
     while the box changes its size, and nothing outside the box. */
  :host([data-morphing]) .shell::part(dialog),
  :host([data-morphing]) .shell::part(body) {
    overflow: hidden;
  }

  /* The round placeholder: a spinner in a circle, no header and no footer (it has no content for them). */
  :host([data-spinner]) .shell::part(dialog) {
    min-width: 0;
    width: 3.25em;
    height: 3.25em;
    border-radius: 50%;
    align-items: center;
    justify-content: center;
  }

  :host([data-spinner]) .shell::part(body) {
    min-height: 0;
    padding: 0;
    align-items: center;
    justify-content: center;
    overflow: hidden;
  }

  .dialog-spinner {
    width: 2.2em;
    height: 2.2em;
    border: 3px solid color-mix(in srgb, currentColor 20%, transparent);
    border-top: 3px solid var(--ui-accent-color);
    border-radius: 50%;
    animation: spin-plain 1s linear infinite;
    box-sizing: border-box;
  }

  /* The body's parts: one below the other. */
  .parts {
    display: flex;
    flex-direction: column;
    gap: 0.5em;
    min-width: 0;
  }

  /* The content part passes the height of a maximized dialog or a drawer on, so content can fill it: the part is a
     column at least as high as the body's free room, and the slotted content grows with it. The page takes it from
     there with CSS keyed on [data-maximized], which is on this element, an ancestor of the content in the light DOM.
     Not shrinking: longer content still scrolls the body. In a drawer, which is always as high as the window, its
     content can put a row of its own at the bottom, above the buttons. */
  :host(:is([data-maximized], [data-surface="drawer"])) .parts,
  :host(:is([data-maximized], [data-surface="drawer"])) .part[data-part="content"] {
    flex: 1 0 auto;
    display: flex;
    flex-direction: column;
  }

  :host(:is([data-maximized], [data-surface="drawer"])) ::slotted([slot="content"]) {
    flex: 1 0 auto;
  }

  /* One part per body slot, so an empty intro/outro can be taken out of the flex flow — the row gap above would
     otherwise show around nothing. */
  .parts > .part {
    min-width: 0;
  }
  .parts > .part[hidden] {
    display: none;
  }

  /* The icon: the slotted one, or a question's in its place. Glyphs sized in em. */
  .icon {
    display: flex;
  }

  .dialog-icon {
    display: flex;
  }

  ::slotted([slot="icon"]) {
    display: flex;
  }

  :host([data-dialog-type="info"]) .dialog-icon,
  :host([data-dialog-type="confirm"]) .dialog-icon,
  :host([data-dialog-type="decide"]) .dialog-icon,
  :host([data-dialog-type="success"]) .dialog-icon {
    color: var(--ui-accent-color);
  }

  :host([data-dialog-type="warn"]) .dialog-icon,
  :host([data-dialog-type="error"]) .dialog-icon,
  :host([data-critical]) .dialog-icon {
    color: var(--ui-danger-color);
  }

  /* The app's own controls (DialogViewConfig.headerActions), passed on as one element: a row. */
  .header-actions ::slotted(*) {
    display: flex;
    align-items: center;
    gap: 0.15em;
  }

  /* The details (DialogViewConfig.details): a toggle in the text's color with a chevron
     of our own (turned down while open), the content in a faint box below it, which
     scrolls when it is long. Opening and closing animate the height of .details-clip
     (#toggleDetails in element.ts). */
  .details-toggle {
    display: flex;
    align-items: center;
    gap: 0.35em;
    width: fit-content;
    list-style: none;
    cursor: pointer;
    user-select: none;
    border-radius: 2px;
    color: var(--ui-text-color);
  }
  .details-toggle::-webkit-details-marker {
    display: none;
  }
  .details-toggle:focus-visible {
    outline: 2px solid var(--ui-accent-color);
    outline-offset: var(--ui-focus-ring-offset);
  }
  .details-chevron {
    display: flex;
    font-size: 0.8em;
    transition: rotate ${DETAILS_TOGGLE_ANIM_MS}ms linear;
  }
  .details[data-expanded] .details-chevron {
    rotate: 90deg;
  }
  :host(:dir(rtl)) .details-chevron {
    scale: -1 1;
  }
  :host(:dir(rtl)) .details[data-expanded] .details-chevron {
    rotate: -90deg;
  }
  /* border-box: the animated height includes the padding, so it really ends at 0. */
  /* The bar of a progress dialog: a thin track, filled in the primary color up to its value
     (moving smoothly to each new one); indeterminate, a stripe runs through it. */
  .progress {
    position: relative;
    height: 0.4em;
    margin-top: 0.25em;
    overflow: hidden;
    border-radius: 2px;
    background-color: color-mix(in srgb, var(--ui-text-color) 10%, transparent);
  }
  .progress-part {
    display: flex;
    flex-direction: column;
    gap: 0.4em;
  }
  .progress-part[hidden] {
    display: none;
  }
  /* The status keeps its line also without a text: the dialog does not grow when the first one comes. */
  .progress-status[hidden] {
    display: block;
    visibility: hidden;
  }
  .progress-status {
    min-height: 1lh;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
    font-size: 0.85em;
    color: color-mix(in srgb, var(--ui-text-color) 65%, transparent);
  }
  .progress-fill {
    width: 0;
    height: 100%;
    border-radius: 2px;
    background-color: var(--ui-accent-color);
    transition: width ${PROGRESS_ANIM_MS}ms ease-out;
  }
  .progress[data-indeterminate] .progress-fill {
    position: absolute;
    inset-block: 0;
    width: 40%;
    transition: none;
    animation: progress-run 1.4s ease-in-out infinite;
  }
  @keyframes progress-run {
    from {
      inset-inline-start: -40%;
    }
    to {
      inset-inline-start: 100%;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .progress-fill {
      transition: none;
    }
    /* No motion: a still, faint fill of the whole track. */
    .progress[data-indeterminate] .progress-fill {
      width: 100%;
      inset-inline-start: 0;
      opacity: 0.4;
      animation: none;
    }
  }

  /* The copy button: on the toggle's line, at the inline end, shown while the details
     are open (a child of the <details>, so hidden with its content). */
  .details {
    position: relative;
  }
  /* Apart from the message: the body's gap and this, 1em in all. */
  .parts > .details {
    margin-top: 0.5em;
  }
  .details-copy {
    position: absolute;
    top: 0;
    inset-inline-end: 0;
    display: flex;
    align-items: center;
    gap: 0.35em;
    padding: 0 0.25em;
    border: none;
    border-radius: 2px;
    background: none;
    font: inherit;
    line-height: inherit;
    color: var(--ui-text-color);
    cursor: pointer;
    opacity: 0.75;
    transition: opacity ${DETAILS_TOGGLE_ANIM_MS}ms linear;
  }
  .details-copy:hover {
    opacity: 1;
  }
  .details-copy:focus-visible {
    outline: 2px solid var(--ui-accent-color);
    outline-offset: var(--ui-focus-ring-offset);
  }
  .details:not([data-expanded]) .details-copy {
    opacity: 0;
  }
  .details-copy svg {
    font-size: 0.85em;
  }
  .details-clip {
    box-sizing: border-box;
    padding-top: 0.5em;
  }
  .details-body {
    max-height: 12em;
    overflow: auto;
    overscroll-behavior: none;
    padding: 0.5em 0.75em;
    border-radius: 2px;
    background-color: color-mix(in srgb, var(--ui-text-color) 5%, transparent);
    overflow-wrap: anywhere;
  }
  @media (prefers-reduced-motion: reduce) {
    .details-chevron {
      transition: none;
    }
  }

  /* Turns "\n" in a caller's plain string into a line break. Set only on slots the
     element has found to hold text and no markup (see #syncSlotPresence) — a Lit or JSX
     template is full of source-formatting newlines that must stay collapsed. */
  .pre-line {
    white-space: pre-line;
  }

  /* The footer's parts are the dialogs': the note across the whole dialog, the checkbox and the buttons' row with
     their own room. */
  .shell::part(footer) {
    display: block;
    padding: 0;
  }

  .footer {
    user-select: none;
  }

  /* A question asked in place of the content: the body is hidden (still in the DOM, so nothing typed is lost) and
     the footer, with the question and its two buttons, shows alone. */
  /* The header's stand-ins: a question icon, and the question's title if it has one. */
  .ask-icon,
  .ask-title {
    display: none;
  }
  :host([data-asking]) .dialog-icon {
    display: none;
  }
  /* No close button (and no maximize button) while a question is asked: its buttons are the answers; Escape still
     gives the one it gives. */
  :host([data-asking]) .shell::part(close),
  :host([data-asking]) .shell::part(maximize) {
    display: none;
  }
  :host([data-asking]) .ask-icon {
    display: flex;
    flex: none;
    align-items: center;
    justify-content: center;
    line-height: 1;
    color: var(--ui-accent-color);
  }
  :host([data-asking]) .ask-icon[data-tone="error"] {
    color: var(--ui-danger-color);
  }
  .ask-icon svg {
    display: block;
    width: 1em;
    height: 1em;
    overflow: visible;
  }
  :host([data-asking][data-ask-title]) .ask-title {
    display: block;
  }
  :host([data-asking][data-ask-title]) .title,
  :host([data-asking][data-ask-title]) .subtitle {
    display: none;
  }
  :host([data-asking]) .footer .note-icon {
    display: none;
  }
  :host([data-asking]) .shell::part(body) {
    display: none;
  }
  :host([data-asking]) .shell::part(footer) {
    flex: 1 1 auto;
    display: flex;
    flex-direction: column;
    justify-content: center;
  }
  :host([data-asking]) .footer .note {
    border: none;
    background: none;
    font-size: 1em;
  }
  /* The question's text left-aligned, the buttons stay centered. */
  :host([data-asking]) .footer .note-inner {
    justify-content: start;
    text-align: start;
  }
  :host([data-asking]) .footer .action-buttons {
    justify-content: center;
  }

  /* The checkbox (the opt-out, "Create another") at the start of the buttons' line, the
     buttons at its end; wrapped onto a line of its own above them when the dialog is
     narrow. */
  .footer-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
  }
  .footer-row .action-buttons {
    flex: 1 0 auto;
  }
  .check-box {
    display: flex;
    padding-inline: 1.5em 0;
  }
  .check-box[hidden] {
    display: none;
  }
  .check {
    font-size: 0.9em;
  }

  .footer .action-buttons[hidden] {
    display: none;
  }

  .footer .action-buttons {
    display: flex;
    flex-direction: row-reverse;
    gap: 0.4em;
    /* A little more room above and below the buttons. */
    padding: 0.8em 1.5em;
  }

  /* A drawer ends at the window's edge: below its buttons as much room as above its header's title, so they do not
     sit on the edge. */
  :host([data-surface="drawer"]) .footer .action-buttons {
    padding-block-end: 1.25em;
  }

  /* A link button (a tertiary action) at the start of the line, after the checkbox; the room
     between it and the other buttons. Several: in their order, the first at the very start. */
  .footer .action-button[variant='link'] {
    order: 1;
  }
  .footer .action-button[variant='link']:not([variant='link'] ~ *) {
    margin-inline-end: auto;
  }

  /* A dialog as wide as its buttons leaves no room there: a least distance, more than the buttons' own gap (an
     empty item between the two kinds: it comes last, so in the reversed row before the other buttons). Such a
     dialog may be a bit wider than the others, so four buttons and the distance fit. */
  .footer .action-buttons:has(.action-button[variant='link'])::after {
    flex: none;
    width: 1.2em;
    content: '';
  }

  /* The buttons are the package's (their look: the theme's); the dialog adds only their spinner. */
  .action-button {
    position: relative;
  }

  .action-button::part(button) {
    min-width: 5em;
    padding: 0.5em 1.25em;
  }

  /* A link button keeps the padding (the others' height and baseline, room to click), not the least width. So
     its focus ring is on its edge, like the others'. */
  .action-button[variant='link']::part(button) {
    min-width: 0;
    margin-inline: 0;
  }

  .action-button[variant='link']::part(button):focus-visible {
    outline-offset: var(--ui-focus-ring-offset);
  }

  .action-button .spinner {
    display: none;
  }

  /* Busy: a turning ring in the text's place, the button keeps its width. */
  .action-button[data-loading] .spinner {
    display: block;
    position: absolute;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%) rotate(0deg);
    width: 1.25em;
    height: 1.25em;
    border: 2px solid color-mix(in srgb, currentColor 20%, transparent);
    border-top: 2px solid currentColor;
    border-radius: 50%;
    animation: spin 1s linear infinite;
    overflow: hidden;
    box-sizing: border-box;
  }

  .action-button[data-loading] .button-text {
    visibility: hidden;
  }

  /* Note (see FormAttempt.reject): lives inside the footer (see element.ts
     #buildChrome), as its first child, with no gap, and edge-to-edge across the dialog with no rounding.
     Flat fill, normal text color, reddish icon.

     The enter/exit collapse is animated in JS (element.ts #animateNoteHeight)
     via the Web Animations API, using the element's measured height rather than a CSS
     transition: a height transition needs a concrete end value and "auto" isn't one.
     overflow: hidden below clips the content during that animation. */
  /* The animated wrapper. It is the element whose height is driven (see
     #animateNoteHeight), and it stays in the chrome for the dialog's whole life —
     only its slots fill and empty — so the collapse has something stable to run on. */
  .note-region {
    box-sizing: border-box;
    overflow: hidden;
  }
  /* Collapsed rather than display:none so the region stays in the accessibility tree and
     its role="alert" can announce (see #buildChrome). Its own overflow does the hiding,
     and the JS height animation overrides this while it plays. */
  .note-region.collapsed {
    height: 0;
  }

  .note {
    margin: 0;
    /* Border-box so the two 1px borders sit inside the natural height the wrapper
       measures, rather than adding to it. */
    box-sizing: border-box;
    border: none;
    border-top: 1px solid #e8e8e8;
    border-bottom: 1px solid #e8e8e8;
    border-radius: 0;
    color: var(--ui-text-color);
    background-color: #f8f8f8;
    font-size: 0.85em;
    line-height: 1.35;
    user-select: text;
    overflow: hidden;
  }

  .note-inner {
    display: flex;
    align-items: center;
    gap: 0.85em;
    padding: 0.85em 1.5em;
  }

  .note .note-icon {
    flex: none;
    display: flex;
    align-items: center;
    font-size: 1.5em;
    line-height: 1;
    color: var(--ui-danger-color);
  }

  /* A question (FormAttempt.ask): not an error, so the primary color on a light ground of
     it, with a question mark. */
  .note[data-tone="question"] {
    background-color: color-mix(in srgb, var(--ui-accent-color) 8%, transparent);
  }
  .note[data-tone="question"] .note-icon {
    color: var(--ui-accent-color);
  }

  .note-body {
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 1px;
  }
  .note-title {
    font-weight: 600;
    line-height: 1.15;
  }
  /* A plain string: "\n" breaks the line (e.g. the discard question and its Esc hint). */
  .note-text {
    line-height: 1.25;
    white-space: pre-line;
  }
  .note-icon svg {
    display: block;
    width: 1em;
    height: 1em;
    /* This glyph draws to the edge of its 16×16 viewBox; the SVG viewport would
       otherwise shave that outer edge at this small size. */
    overflow: visible;
  }


  @keyframes spin {
    from { transform: translate(-50%, -50%) rotate(0deg); }
    to { transform: translate(-50%, -50%) rotate(360deg); }
  }

  @keyframes spin-plain {
    to { transform: rotate(360deg); }
  }
`;

// One stylesheet per theme, shared by its dialogs: the theme's values are put straight into the CSS (no custom
// properties, so nothing inherits into the slotted content).
function dialogStyleSheet(theme: Theme): CSSStyleSheet {
  return themedStyleSheet(dialogCss, theme);
}

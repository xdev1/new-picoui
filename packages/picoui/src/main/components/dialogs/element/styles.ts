// -------------------------------------------------------------------
// # Styles & timing
// -------------------------------------------------------------------

import type { UiTheme } from '../../../api/theme.js';
import { themedStyleSheet } from '../../shared/stylesheet.js';

export {
  BACKDROP_FADE_IN_ANIM_MS,
  BACKDROP_FADE_OUT_ANIM_MS,
  BUTTON_SPINNER_DELAY_MS,
  CLOSE_ANIMATION_FALLBACK_MS,
  COPIED_SHOW_MS,
  DETAILS_TOGGLE_ANIM_MS,
  DIALOG_CLOSE_ANIM_MS,
  DIALOG_GROW_ANIM_MS,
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

// Duration of the real dialog's grow-in (entrance) animation — used for the first real
// dialog in a scope and every in-scope swap (see #growIn in element.ts).
const DIALOG_GROW_ANIM_MS = 200;

// Duration of the change between the form and a question in its place (FormAttempt.ask):
// the box takes its new size at once, its content is gone for a moment (the first 30%) and
// then fades in: like a fade out and in, without delaying the change (see #morphQuestion in
// element.ts).
const QUESTION_MORPH_ANIM_MS = 300;

// Duration of the spinner placeholder's drop-in animation (see #growIn in element.ts).
const SPINNER_DROP_ANIM_MS = 500;

// Duration of the dialog's fade-out (close) animation.
const DIALOG_CLOSE_ANIM_MS = 200;

// Duration of the backdrop's fade-in animation (dialog opening).
const BACKDROP_FADE_IN_ANIM_MS = 200;

// Duration of the backdrop's fade-out animation (dialog closing).
const BACKDROP_FADE_OUT_ANIM_MS = 200;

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

// Belt-and-braces close timeout in case the close animation's `animationend` never fires.
const CLOSE_ANIMATION_FALLBACK_MS = DIALOG_CLOSE_ANIM_MS + 100;

const DIALOG_CSS = /* css */ `
  dialog {
    outline: none;
    position: fixed;
    /* Horizontally centered; vertically a bit above the middle (not anchored near the top,
       where a tall dialog ran past the bottom): the top edge at the middle, then up by 40% of the dialog's own height (a percentage
       of translate is the element's own size) plus 10dvh, so the free space is split
       40/60 above and below it. Never closer than 2em to the top (max()), and with the
       max-height below never past the bottom. translate is its own property: the open
       animation's transform (element.ts, #growIn) adds to it. */
    inset-inline: 0;
    inset-block: 50dvh auto;
    translate: 0 max(calc(2em - 50dvh), calc(-40% - 10dvh));
    width: fit-content;
    /* Cap the line length so a long single-line message wraps to a few lines instead of
       stretching the dialog very wide - a calmer width/height ratio. Still shrinks to fit
       the viewport on small screens.
       The cap is what a message *just* over it has to live with: sizing here is computed
       from the unwrapped text and never revisited once it wraps, so such a message pins
       the box to the full cap and then fills only part of it. A tighter cap keeps that
       leftover small. It costs height on genuinely long text, which wraps a line or two
       further, and nothing at all on text that already fits. */
    max-width: min(calc(100dvw - 4em), 26em);
    height: fit-content;
    max-height: calc(100dvh - 4em);
    margin-inline: auto;
    margin-block: 0;
    color: var(--param-text-color);
    background-color: var(--param-background-color);
    border: none;
    border-radius: var(--param-popup-border-radius);
    min-width: 22em;
    box-sizing: border-box;
    padding: 0;
    overflow: auto;
    /* No bounce at the ends of a scroll area (Firefox's elastic overscroll), here and in
       the bodies below. */
    overscroll-behavior: none;
    box-shadow: 0 10px 30px -5px rgba(0,0,0,0.25), 0 4px 10px -4px rgba(0,0,0,0.15);  
  }

  dialog[open].closing {
    animation: dialog-fade-out ${DIALOG_CLOSE_ANIM_MS}ms ease-in-out;
  }

  dialog[open]::backdrop {
    background-color: rgba(0, 0, 0, 0.4);
  }

  dialog[open]:not(.closing)::backdrop {
    animation: backdrop-fade-in ${BACKDROP_FADE_IN_ANIM_MS}ms ease-in-out;
  }

  dialog[open].closing::backdrop {
    animation: backdrop-fade-out ${BACKDROP_FADE_OUT_ANIM_MS}ms ease-in-out;
  }

  /* Form dialogs get a bit more room so labelled fields aren't cramped. Placed like every
     centered dialog (above); a note added to a form (a failed save) moves it up by 40% of
     the note's height. */
  :host([data-dialog-type="form"]) dialog {
    min-width: 26em;
  }

  /* A progress dialog: a bit wider, so its bar is no stub. */
  :host([data-dialog-type="progress"]) dialog {
    min-width: min(calc(100dvw - 4em), 26em);
  }

  /* With details (technical text: a response, a stack trace): wider, so their lines break less. Before the
     drawer's and the named widths' rules, which win. */
  dialog:has(.details:not([hidden])) {
    min-width: min(calc(100dvw - 4em), 28em);
  }

  /* ---- Drawer surface ------------------------------------------------------
     Same modal <dialog> as the centered surface, for every dialog type — only the geometry changes, so the focus
     trap, inert background, Escape handling and ::backdrop all keep working untouched.
     Undoes the centering above: auto on the start side pushes the panel to the inline-end
     edge (right in LTR, left in RTL) and it fills the block axis. */
  :host([data-surface="drawer"]) dialog {
    inset: 0;
    translate: none;
    margin-inline-start: auto;
    margin-inline-end: 0;
    margin-block: 0;
    /* As wide as the content's narrowest layout (min-content: text still wraps), at least
       the named width (data-width, below; "medium" by default) and never past the viewport:
       content that needs more room (a min-width, a wide table) widens it. The floor also
       replaces the base rule's 22em, which would exceed the panel on a narrow phone. */
    width: min-content;
    min-width: min(calc(100dvw - 2em), 30em);
    max-width: calc(100dvw - 2em);
    height: 100dvh;
    max-height: none;
    border-radius: 0;
    /* The panel itself doesn't scroll — its body does (below) — so the title and the
       action buttons stay put on a long form. */
    overflow: hidden;
  }

  /* ---- Named widths (data-width) ------------------------------------------
     For both surfaces. "default" keeps each surface's own sizing (a centered dialog sizes
     itself to its text, up to 26em; a drawer is "medium"). The others are the floor of the
     width: the theme's mediumWidth, wideWidth and extraWideWidth, the viewport. */
  :host([data-surface="drawer"][data-width="wide"]) dialog {
    min-width: min(calc(100dvw - 2em), 48em);
  }

  :host([data-surface="drawer"][data-width="extraWide"]) dialog {
    min-width: min(calc(100dvw - 2em), 64em);
  }

  :host([data-surface="drawer"][data-width="full"]) dialog {
    min-width: calc(100dvw - 2em);
  }

  /* A centered dialog of a named width: like the drawer, as wide as its content needs, at
     least that width, and never past the viewport (2em of it on each side). After the
     form rule above, whose 26em floor it replaces. Placed vertically like every centered
     dialog (the base rule). */
  :host(:not([data-surface="drawer"]):is([data-width="medium"], [data-width="wide"], [data-width="extraWide"], [data-width="full"])) dialog {
    width: min-content;
    max-width: calc(100dvw - 4em);
  }

  :host(:not([data-surface="drawer"])[data-width="medium"]) dialog {
    min-width: min(calc(100dvw - 4em), 30em);
  }

  :host(:not([data-surface="drawer"])[data-width="wide"]) dialog {
    min-width: min(calc(100dvw - 4em), 48em);
  }

  :host(:not([data-surface="drawer"])[data-width="extraWide"]) dialog {
    min-width: min(calc(100dvw - 4em), 64em);
  }

  :host(:not([data-surface="drawer"])[data-width="full"]) dialog {
    min-width: calc(100dvw - 4em);
  }

  /* A question in place of the content: the dialog is only as
     wide as the question needs, not the form's floor (the attributes are always on the
     host; naming them all outweighs the rules of the form and the named widths above). */
  :host([data-asking][data-dialog-type][data-surface][data-width]:not([data-surface="drawer"])) dialog {
    width: fit-content;
    min-width: 0;
  }

  /* The morph between the form and a question (data-morphing, see #morphQuestion in
     element.ts): no scrollbars while the box changes its size, and nothing outside the box
     (the open dialog does not clip, see below, and the content, kept at its final size
     meanwhile, would stick out of the morphing box).
     ([data-surface] is always on the host, and \`dialog[open]:not(.spinner-dialog)\`
     matches the open dialog's rule: together they outweigh it and the body's rules below,
     which come later.) */
  :host([data-morphing][data-surface]) dialog[open]:not(.spinner-dialog),
  :host([data-morphing][data-surface]) .dialog-content .body {
    overflow: hidden;
  }

  /* ---- Maximized (data-maximized, see DialogConfig.maximizable) --------------------
     The whole viewport, for both surfaces and every width: no margin, no rounding. The
     three attributes are always on the host; naming them all makes this more specific than
     the rules of the named widths above (two conditions in their :host()). */
  :host([data-maximized][data-surface][data-width]) dialog {
    inset: 0;
    translate: none;
    width: 100dvw;
    min-width: 0;
    max-width: none;
    height: 100dvh;
    max-height: none;
    margin: 0;
    border-radius: 0;
  }

  /* Its content fills that height, so the buttons sit at the bottom edge and the body
     takes the rest (the drawer's content does already). */
  :host([data-maximized]:not([data-surface="drawer"])) .dialog-content {
    flex: 1 1 auto;
  }

  :host([data-maximized]:not([data-surface="drawer"])) .dialog-content .body {
    flex: 1 1 auto;
  }

  /* The content part passes that height on (both surfaces), so content can fill the
     maximized dialog: the part is a column at least as high as the body's free room, and
     the slotted content grows with it. The page takes it from there with CSS keyed on
     [data-maximized], which is on the dialog element, an ancestor of the content in the
     light DOM. Not shrinking: longer content still scrolls the body.
     The same in a drawer, which is always as high as the window: its content can put a
     row of its own at the bottom, above the buttons. */
  :host(:is([data-maximized], [data-surface="drawer"])) .dialog-content .body > .part[data-part="content"] {
    flex: 1 0 auto;
    display: flex;
    flex-direction: column;
  }

  :host(:is([data-maximized], [data-surface="drawer"])) ::slotted([slot="content"]) {
    flex: 1 0 auto;
  }

  /* Only the body scrolls, also in a centered dialog: the header (title, close button) and
     the footer (note, action buttons) stay in place, like in the drawer below. The open
     dialog is a column whose one child, the content, shrinks to the dialog's max-height
     (not a max-height of its own: the content's em may differ from the dialog's, e.g. with
     a theme's fontSize, and the few pixels between them gave the dialog a second scroll
     bar). Not the spinner placeholder, which centers its spinner itself.
     Not clipping: its body scrolls, the dialog never does. The
     dialog's \`translate\` (its vertical position) makes it the containing block of the
     fixed popups inside it (a date picker's calendar, a select's list: \`floatingStrategy:
     "fixed"\`, meant to escape the scrolling body), so its own overflow clipped them at its
     edges. */
  :host(:not([data-surface="drawer"])) dialog[open]:not(.spinner-dialog) {
    display: flex;
    flex-direction: column;
    overflow: visible;
  }

  :host(:not([data-surface="drawer"])) .dialog-content {
    display: flex;
    flex-direction: column;
    flex: 0 1 auto;
    min-height: 0;
  }

  :host(:not([data-surface="drawer"])) .dialog-content .body {
    flex: 0 1 auto;
    overflow-y: auto;
    overscroll-behavior: none;
  }

  :host(:not([data-surface="drawer"])) .dialog-content > :not(.body) {
    flex: none;
  }

  :host([data-surface="drawer"]) .dialog-content {
    display: flex;
    flex-direction: column;
    height: 100%;
    /* Same reason as min-width above: the base 20em floor is wider than the panel on a
       small screen. */
    min-width: 0;
  }

  :host([data-surface="drawer"]) .dialog-content .body {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    overscroll-behavior: none;
  }

  /* Slides out to the edge rather than fading in place. Transforms have no logical
     equivalent, so right-to-left text has a keyframe of its own (to the left edge). */
  :host([data-surface="drawer"]) dialog[open].closing {
    animation: drawer-slide-out ${DIALOG_CLOSE_ANIM_MS}ms ease-in-out;
  }

  :host([data-surface="drawer"]:dir(rtl)) dialog[open].closing {
    animation-name: drawer-slide-out-rtl;
  }

  /* Hidden rather than absent when the dialog has no icon: the renderer renders a fixed
     set of slot wrappers (that is what lets a framework diff them), so an empty one is
     always assigned and would otherwise claim the header's gap. The id selector beats the
     UA [hidden] rule, hence the explicit pairing. */
  #icon[hidden] {
    display: none;
  }

  #icon {
    flex: none;
    display: flex;
    align-items: center;
    justify-content: center;
    /* The slotted glyphs are sized in em (width/height="1em" in the markup), so this
       is the single lever for how large the header icon renders. */
    font-size: 1.6em;
    line-height: 1;
  }

  /* The icon is projected through the "icon" slot (light DOM), so this stylesheet
     can't reach the <svg> inside it: ::slotted() selects only the slotted node itself,
     never its descendants. Sizing and overflow of these glyphs are baked into the SVG
     markup (see icons.ts); this only avoids the inline-element baseline gap on the
     wrapper. */
  ::slotted([slot="icon"]) {
    display: flex;
  }

  :host([data-dialog-type="info"]) #icon,
  :host([data-dialog-type="confirm"]) #icon,
  :host([data-dialog-type="decide"]) #icon,
  :host([data-dialog-type="success"]) #icon {
    color: var(--param-accent-color);
  }

  :host([data-dialog-type="warn"]) #icon,
  :host([data-dialog-type="error"]) #icon,
  :host([data-critical]) #icon {
    color: var(--param-danger-color);
  }

  .dialog-content {
    /* Chrome (titles, buttons) stays unselectable; the body and note opt back
       into text selection below so error messages can be copied. */
    user-select: none;
    min-width: 20em;
    font-size: var(--param-font-size);
    font-family: var(--param-font-family);
  }

  .dialog-content .header {
    display: flex;
    align-items: center;
    gap: 0.6em;
    padding: 1.25em 1.5em 0.75em;
  }

  /* Grows to fill the row so the close button is pushed to the far edge; min-width: 0
     lets long titles wrap/ellipsize instead of overflowing. */
  .dialog-content .header .titles {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
  }

  .dialog-content .header .titles .title {
    font-size: 1.1em;
    font-weight: 600;
    line-height: 1.25;
  }

  .dialog-content .header .titles .subtitle {
    font-size: 0.95em;
    line-height: 1.25;
    margin-top: -0.1em;
    opacity: 0.8;
  }

  .dialog-content .body {
    display: flex;
    flex-direction: column;
    gap: 0.5em;
    padding: 0 1.5em 1.1em 1.5em;
    min-height: 1.75em;
    line-height: 1.25em;
    user-select: text;
    /* pretty, not balance. The dialog is sized from the *unwrapped* text (see the
       width/max-width above), so a message just past the width cap takes the box to full
       width - and balance would then split it into two short, equal lines and leave the
       rest of that width empty, because balancing never feeds back into sizing. pretty
       keeps the orphan avoidance and lets the lines fill the box.
       Progressively enhanced: browsers without support fall back to normal wrapping. */
    text-wrap: pretty;
  }

  /* One shadow-side part per body slot, so an empty intro/outro can be taken out of the
     flex flow — the row gap above would otherwise show around nothing. It has to be a
     shadow element: styling the slotted wrapper instead is not an option, since any rule
     in the outer tree beats ::slotted() regardless of specificity. */
  .dialog-content .body > .part {
    min-width: 0;
  }
  .dialog-content .body > .part[hidden] {
    display: none;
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
    color: var(--param-text-color);
  }
  .details-toggle::-webkit-details-marker {
    display: none;
  }
  .details-toggle:focus-visible {
    outline: 2px solid var(--param-accent-color);
    outline-offset: var(--param-focus-ring-offset);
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
    background-color: color-mix(in srgb, var(--param-text-color) 10%, transparent);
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
    color: color-mix(in srgb, var(--param-text-color) 65%, transparent);
  }
  .progress-fill {
    width: 0;
    height: 100%;
    border-radius: 2px;
    background-color: var(--param-accent-color);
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
  .dialog-content .body > .details {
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
    color: var(--param-text-color);
    cursor: pointer;
    opacity: 0.75;
    transition: opacity ${DETAILS_TOGGLE_ANIM_MS}ms linear;
  }
  .details-copy:hover {
    opacity: 1;
  }
  .details-copy:focus-visible {
    outline: 2px solid var(--param-accent-color);
    outline-offset: var(--param-focus-ring-offset);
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
    background-color: color-mix(in srgb, var(--param-text-color) 5%, transparent);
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

  .dialog-content .footer {
    user-select: none;
  }

  /* A question asked in place of the content: the body is
     hidden (still in the DOM, so nothing typed is lost) and the footer, with the question
     and its two buttons, shows alone; */
  /* The header's stand-ins: a question icon, and the question's title if it has one. */
  #ask-icon,
  .ask-title {
    display: none;
  }
  :host([data-asking]) #icon {
    display: none;
  }
  /* No close button (and no maximize button) while a question is asked: its buttons are the
     answers; Escape still gives the one it gives. */
  :host([data-asking]) .header-buttons,
  :host([data-asking]) .header-actions {
    display: none;
  }
  :host([data-asking]) #ask-icon {
    display: flex;
    flex: none;
    align-items: center;
    justify-content: center;
    font-size: 1.6em;
    line-height: 1;
    color: var(--param-accent-color);
  }
  :host([data-asking]) #ask-icon[data-tone="error"] {
    color: var(--param-danger-color);
  }
  #ask-icon svg {
    display: block;
    width: 1em;
    height: 1em;
    overflow: visible;
  }
  :host([data-asking][data-ask-title]) .ask-title {
    display: block;
  }
  :host([data-asking][data-ask-title]) .titles > :not(.ask-title) {
    display: none;
  }
  :host([data-asking]) .dialog-content .footer .note-icon {
    display: none;
  }
  :host([data-asking]) .dialog-content .body {
    display: none;
  }
  :host([data-asking]) .dialog-content .footer {
    flex: 1 1 auto;
    display: flex;
    flex-direction: column;
    justify-content: center;
  }
  :host([data-asking]) .dialog-content .footer .note {
    border: none;
    background: none;
    font-size: 1em;
  }
  /* The question's text left-aligned, the buttons stay centered. */
  :host([data-asking]) .dialog-content .footer .note-inner {
    justify-content: start;
    text-align: start;
  }
  :host([data-asking]) .dialog-content .footer .action-buttons {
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

  .dialog-content .footer .action-buttons[hidden],
  .close-button[hidden] {
    display: none;
  }

  .dialog-content .footer .action-buttons {
    display: flex;
    flex-direction: row-reverse;
    gap: 0.4em;
    /* A little more room above and below the buttons. */
    padding: 0.8em 1.5em;
  }

  /* A drawer ends at the window's edge: below its buttons as much room as above its header's title, so they do not
     sit on the edge. */
  :host([data-surface="drawer"]) .dialog-content .footer .action-buttons {
    padding-block-end: 1.25em;
  }

  /* A link button (a tertiary action) at the start of the line, after the checkbox; the room
     between it and the other buttons. Several: in their order, the first at the very start. */
  .dialog-content .footer .action-button[variant='link'] {
    order: 1;
  }
  .dialog-content .footer .action-button[variant='link']:not([variant='link'] ~ *) {
    margin-inline-end: auto;
  }

  /* A dialog as wide as its buttons leaves no room there: a least distance, more than the buttons' own gap (an
     empty item between the two kinds: it comes last, so in the reversed row before the other buttons). Such a
     dialog may be a bit wider than the others, so four buttons and the distance fit. */
  .dialog-content .footer .action-buttons:has(.action-button[variant='link'])::after {
    flex: none;
    width: 1.2em;
    content: '';
  }
  dialog:has(.action-button[variant='link']) {
    max-width: min(calc(100dvw - 4em), 29em);
  }

  /* The buttons are the package's (their look: the theme's); the dialog adds only their spinner. */
  .action-button {
    position: relative;
  }

  .action-button::part(button) {
    min-width: 5em;
    padding: 0.5em 1.25em;
  }

  /* A link button keeps the padding (the others' height and baseline, room to click), not the least width: its
     focus ring fits its text. */
  .action-button[variant='link']::part(button) {
    min-width: 0;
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

  /* Maximize/Restore (only with maximizable) and close, at the end of the header, at its
     top. Close together: they are one group, not two items of the header's gap. */
  .header-buttons {
    flex: none;
    display: flex;
    align-self: flex-start;
    gap: 0.15em;
  }

  /* The app's own controls (DialogViewConfig.headerActions), before those buttons: a row, on the title's line. */
  .header-actions {
    flex: none;
    align-self: flex-start;
  }
  .header-actions[hidden] {
    display: none;
  }
  .header-actions ::slotted(*) {
    display: flex;
    align-items: center;
    gap: 0.15em;
  }

  /* A line between the app's controls and the header's own buttons, while both are there. */
  .header-actions:not([hidden]) + .header-buttons:has(> :not([hidden]))::before {
    content: '';
    flex: none;
    align-self: center;
    width: 1px;
    height: 1.1em;
    margin-inline-end: 0.45em;
    background-color: var(--param-divider-color);
  }

  /* The maximize button has the look of the close button (it carries both classes). */
  .close-button {
    align-self: flex-start;
  }

  /* A subtle button of the package as it is, with only its icon: as wide as high. */
  .close-button::part(button) {
    padding-inline: 0.5em;
    color: inherit;
  }

  /* Note (see FormAttempt.reject): lives inside the footer (see element.ts
     #buildChrome), as its first child — flush against the footer's top border
     (the divider line) with no gap, and edge-to-edge across the dialog with no rounding.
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
    color: var(--param-text-color);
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
    color: var(--param-danger-color);
  }

  /* A question (FormAttempt.ask): not an error, so the primary color on a light ground of
     it, with a question mark. */
  .note[data-tone="question"] {
    background-color: color-mix(in srgb, var(--param-accent-color) 8%, transparent);
  }
  .note[data-tone="question"] .note-icon {
    color: var(--param-accent-color);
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


  /* Reduced motion: no slide, no scale; a fade stays (it moves nothing). */
  @media (prefers-reduced-motion: reduce) {
    :host([data-surface="drawer"]) dialog[open].closing,
    :host([data-surface="drawer"]:dir(rtl)) dialog[open].closing {
      animation-name: dialog-fade-out;
    }
  }

  @keyframes drawer-slide-out {
    to {
      transform: translateX(100%);
      opacity: 0;
    }
  }

  @keyframes drawer-slide-out-rtl {
    to {
      transform: translateX(-100%);
      opacity: 0;
    }
  }

  @keyframes dialog-fade-out {
    from { opacity: 1; }
    to { opacity: 0; }
  }

  @keyframes backdrop-fade-in {
    from { opacity: 0; }
    to { opacity: 1; }
  }

  @keyframes backdrop-fade-out {
    from { opacity: 1; }
    to { opacity: 0; }
  }

  @keyframes spin {
    from { transform: translate(-50%, -50%) rotate(0deg); }
    to { transform: translate(-50%, -50%) rotate(360deg); }
  }
`;

const PLACEHOLDER_CSS = /* css */ `
  :host {
    display: contents;
  }

  dialog.spinner-dialog {
    min-width: 0;
    width: 3.25em;
    height: 3.25em;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .dialog-spinner {
    width: 2.2em;
    height: 2.2em;
    border: 3px solid color-mix(in srgb, currentColor 20%, transparent);
    border-top: 3px solid var(--param-accent-color);
    border-radius: 50%;
    animation: spin-plain 1s linear infinite;
    box-sizing: border-box;
  }

  @keyframes spin-plain {
    to { transform: rotate(360deg); }
  }
`;

// One stylesheet per theme, shared by its dialogs: the theme's values are put straight into the CSS (no custom
// properties, so nothing inherits into the slotted content).
function dialogStyleSheet(theme: UiTheme): CSSStyleSheet {
  return themedStyleSheet(DIALOG_CSS + PLACEHOLDER_CSS, theme);
}

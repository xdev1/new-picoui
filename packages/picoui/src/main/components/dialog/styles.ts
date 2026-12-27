import { themedStyles } from '../shared/stylesheet.js';

export { CLOSE_ANIMATION_FALLBACK_MS, DIALOG_CLOSE_ANIM_MS, DIALOG_GROW_ANIM_MS, dialogStyles };

// Duration of the entrance: the box grows in from nothing, a drawer slides in.
const DIALOG_GROW_ANIM_MS = 200;

// Duration of the dialog's fade-out (close) animation, and of the backdrop's fade in and out.
const DIALOG_CLOSE_ANIM_MS = 200;
const BACKDROP_FADE_IN_ANIM_MS = 200;
const BACKDROP_FADE_OUT_ANIM_MS = 200;

// Belt-and-braces close timeout in case the close animation's `animationend` never fires.
const CLOSE_ANIMATION_FALLBACK_MS = DIALOG_CLOSE_ANIM_MS + 100;

// The host has no box: the <dialog> is in the top layer. Its geometry by `surface`, `width` and `maximized`
// (attributes of the host; a default is not reflected, so a rule names the other values).
const dialogCss = /* css */ `
  :host {
    display: contents;
    font-size: var(--ui-large-font-size);
    font-family: var(--ui-font-family);
  }

  dialog {
    outline: none;
    position: fixed;
    /* Horizontally centered; vertically a bit above the middle: the top edge at the middle, then up by 40% of the
       dialog's own height (a percentage of translate is the element's own size) plus 10dvh, so the free space is
       split 40/60 above and below it. Never closer than 2em to the top (max()), and with the max-height below never
       past the bottom. translate is its own property: the entrance's transform adds to it. */
    inset-inline: 0;
    inset-block: 50dvh auto;
    translate: 0 max(calc(2em - 50dvh), calc(-40% - 10dvh));
    width: fit-content;
    /* Cap the line length so a long single-line message wraps to a few lines instead of stretching the dialog very
       wide. Sizing is computed from the unwrapped text and never revisited once it wraps, so a tighter cap keeps the
       leftover small. Still shrinks to fit the viewport on small screens. */
    max-width: min(calc(100dvw - 4em), 26em);
    height: fit-content;
    max-height: calc(100dvh - 4em);
    margin-inline: auto;
    margin-block: 0;
    color: var(--ui-text-color);
    background-color: var(--ui-background-color);
    border: none;
    border-radius: var(--ui-popup-border-radius);
    /* Never wider than the window: a phone is narrower than the least width. */
    min-width: min(calc(100dvw - 4em), 22em);
    box-sizing: border-box;
    padding: 0;
    overflow: auto;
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

  /* ---- Drawer surface ------------------------------------------------------
     The same modal <dialog>, only the geometry changes. Auto on the start side pushes the panel to the inline-end
     edge (right in LTR, left in RTL) and it fills the block axis. */
  :host([surface="drawer"]) dialog {
    inset: 0;
    translate: none;
    margin-inline-start: auto;
    margin-inline-end: 0;
    margin-block: 0;
    /* As wide as the content's narrowest layout (min-content: text still wraps), at least the named width (below;
       "medium" by default) and never past the viewport: content that needs more room widens it. */
    width: min-content;
    min-width: min(calc(100dvw - 2em), 30em);
    max-width: calc(100dvw - 2em);
    height: 100dvh;
    max-height: none;
    border-radius: 0;
    /* The panel itself doesn't scroll, its body does: the header and the footer stay put. */
    overflow: hidden;
  }

  /* ---- Named widths -------------------------------------------------------
     "default" keeps each surface's own sizing (a centered dialog sizes itself to its text, up to 26em; a drawer is
     "medium"). The others are the floor of the width. */
  :host([surface="drawer"][width="wide"]) dialog {
    min-width: min(calc(100dvw - 2em), 48em);
  }

  :host([surface="drawer"][width="extraWide"]) dialog {
    min-width: min(calc(100dvw - 2em), 64em);
  }

  :host([surface="drawer"][width="full"]) dialog {
    min-width: calc(100dvw - 2em);
  }

  /* A centered dialog of a named width: like the drawer, as wide as its content needs, at least that width, and
     never past the viewport (2em of it on each side). */
  :host(:not([surface="drawer"]):is([width="medium"], [width="wide"], [width="extraWide"], [width="full"])) dialog {
    width: min-content;
    max-width: calc(100dvw - 4em);
  }

  :host(:not([surface="drawer"])[width="medium"]) dialog {
    min-width: min(calc(100dvw - 4em), 30em);
  }

  :host(:not([surface="drawer"])[width="wide"]) dialog {
    min-width: min(calc(100dvw - 4em), 48em);
  }

  :host(:not([surface="drawer"])[width="extraWide"]) dialog {
    min-width: min(calc(100dvw - 4em), 64em);
  }

  :host(:not([surface="drawer"])[width="full"]) dialog {
    min-width: calc(100dvw - 4em);
  }

  /* ---- Maximized ----------------------------------------------------------
     The whole viewport, for both surfaces and every width: no margin, no rounding. Only with a Maximize button. */
  :host([maximizable][maximized]) dialog {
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

  /* Its content fills that height, so the footer sits at the bottom edge and the body takes the rest (the drawer's
     content does already). */
  :host([maximizable][maximized]:not([surface="drawer"])) .dialog-content,
  :host([maximizable][maximized]:not([surface="drawer"])) .body {
    flex: 1 1 auto;
  }

  /* Only the body scrolls, also in a centered dialog: the header and the footer stay in place. The open dialog is a
     column whose one child, the content, shrinks to the dialog's max-height. Not clipping: its body scrolls, the
     dialog never does. The dialog's translate makes it the containing block of fixed popups inside it (a date
     picker's calendar, a select's list), so its own overflow would clip them at its edges. */
  :host(:not([surface="drawer"])) dialog[open] {
    display: flex;
    flex-direction: column;
    overflow: visible;
  }

  :host(:not([surface="drawer"])) .dialog-content {
    display: flex;
    flex-direction: column;
    flex: 0 1 auto;
    min-height: 0;
  }

  :host(:not([surface="drawer"])) .body {
    flex: 0 1 auto;
  }

  :host(:not([surface="drawer"])) .dialog-content > :not(.body) {
    flex: none;
  }

  :host([surface="drawer"]) .dialog-content {
    display: flex;
    flex-direction: column;
    height: 100%;
    min-width: 0;
  }

  :host([surface="drawer"]) .body {
    flex: 1;
    min-height: 0;
  }

  /* Slides out to the edge rather than fading in place. Transforms have no logical equivalent, so right-to-left text
     has a keyframe of its own (to the left edge). */
  :host([surface="drawer"]) dialog[open].closing {
    animation: drawer-slide-out ${DIALOG_CLOSE_ANIM_MS}ms ease-in-out;
  }

  :host([surface="drawer"]:dir(rtl)) dialog[open].closing {
    animation-name: drawer-slide-out-rtl;
  }

  .dialog-content {
    /* The header and the footer stay unselectable; the body opts back into text selection, so a message can be
       copied. */
    user-select: none;
    font-size: var(--ui-font-size);
  }

  .header {
    display: flex;
    align-items: center;
    gap: 0.6em;
    padding: 1.25em 1.5em 0.75em;
  }

  .icon {
    flex: none;
    display: flex;
    align-items: center;
    justify-content: center;
    /* An icon sized in em (1em) renders at this size. */
    font-size: 1.6em;
    line-height: 1;
  }

  ::slotted([slot="icon"]) {
    display: flex;
  }

  /* Grows to fill the row so the header's buttons are pushed to the far edge; min-width: 0 lets a long heading wrap
     instead of overflowing. */
  .titles {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
  }

  .heading {
    font-size: 1.1em;
    font-weight: 600;
    line-height: 1.25;
  }

  .subheading {
    font-size: 0.95em;
    line-height: 1.25;
    margin-top: -0.1em;
    opacity: 0.8;
  }

  /* The app's own controls, before the header's buttons: a row, on the heading's line. */
  .header-actions {
    flex: none;
    align-self: flex-start;
    display: flex;
    align-items: center;
    gap: 0.15em;
  }

  /* Maximize/Restore and close, at the end of the header, at its top. Close together: they are one group, not two
     items of the header's gap. */
  .header-buttons {
    flex: none;
    display: flex;
    align-self: flex-start;
    gap: 0.15em;
  }

  /* A line between the app's controls and the header's own buttons, while both are there. */
  .header-actions:not([hidden]) + .header-buttons:has(.header-button:not([hidden]))::before {
    content: '';
    flex: none;
    align-self: center;
    width: 0;
    height: 1.1em;
    margin-inline-end: 0.45em;
    border-inline-start: 1px solid var(--ui-divider-color);
  }

  .header-button {
    align-self: flex-start;
  }

  /* A subtle button of the package as it is, with only its icon: as wide as high. */
  .header-button::part(button) {
    padding-inline: 0.5em;
    color: inherit;
  }

  .header-button svg {
    display: block;
  }

  .body {
    display: flex;
    flex-direction: column;
    gap: 0.5em;
    padding: 0 1.5em 1.1em 1.5em;
    /* Room for a focus ring at the top: a scroll area cuts what lies outside it, and a ring is outside its control's
       border. Taken back by the margin, so the content stays in its place. */
    padding-block-start: 0.3em;
    margin-block-start: -0.3em;
    min-height: 1.75em;
    line-height: 1.25em;
    user-select: text;
    overflow-y: auto;
    overscroll-behavior: none;
    /* pretty, not balance: the dialog is sized from the unwrapped text, and balancing never feeds back into
       sizing. */
    text-wrap: pretty;
  }

  /* One row, its content at the end; wrapped onto more lines when the dialog is narrow. */
  .footer {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: flex-end;
    gap: 0.4em;
    padding: 0.8em 1.5em;
    user-select: none;
  }

  /* A drawer ends at the window's edge: below its footer as much room as above its heading. */
  :host([surface="drawer"]) .footer {
    padding-block-end: 1.25em;
  }

  /* Last, and more specific than the parts' own rules: a part without content takes no room. */
  .header[hidden],
  .icon[hidden],
  .heading[hidden],
  .subheading[hidden],
  .header-actions[hidden],
  .header-button[hidden],
  .footer[hidden] {
    display: none;
  }

  /* Reduced motion: no slide; a fade stays (it moves nothing). */
  @media (prefers-reduced-motion: reduce) {
    :host([surface="drawer"]) dialog[open].closing,
    :host([surface="drawer"]:dir(rtl)) dialog[open].closing {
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
`;

const dialogStyles = themedStyles(dialogCss);

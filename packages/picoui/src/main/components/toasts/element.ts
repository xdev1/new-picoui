// -------------------------------------------------------------------
// The single-toast custom element: its shadow-root stylesheet + markup, the dismiss
// event it emits, and lazy registration under the first free tag. Registration is lazy
// (and the element class is defined *inside* it) so importing this module never touches
// the DOM — keeping the library SSR-safe until a controller is created in a browser.
// -------------------------------------------------------------------

import type { ToastType } from '../../api/toasts/toast.js';
import { ButtonElement } from '../button/button-element.js';
import { createRegistry } from '../shared/registry.js';
import { css } from './css.js';
import { TOAST_ICONS } from './icons.js';
import type { ToastTheme } from './toast-theme.js';
import { DEFAULT_TOAST_THEME } from './toast-theme.js';

export {
  actionButtonTag,
  DISMISS_EVENT,
  darkAccent,
  ensureElementRegistered,
  forgetToastTheme,
  setToastsPaused,
  setToastTheme,
};

// Fired by the shadow-DOM close button and by swipe-to-dismiss; caught (composed +
// bubbling) on the container, which maps event.target (retargeted to the host) to an id.
const DISMISS_EVENT = 'internal-toast:dismiss';

// Size of the close/countdown affordance, and the single lever for it (see .close-wrap).
const AFFORDANCE_SIZE = '1.9em';

// A press held this long without a move selects text rather than swiping.
const LONG_PRESS_MS = 500;
// The move a finger may make before a swipe starts (a tap wobbles).
const SWIPE_SLOP_PX = 8;

// The 600-level accents go muddy against the dark card, so the "dark" appearance lifts them
// toward white. Mixing rather than hard-coding lighter hexes means a caller's own accent
// gets the same lift.
const darkAccent = (accent: string): string => `color-mix(in oklab, ${accent} 65%, white)`;

const shadowStyles = (theme: ToastTheme, scale: string): string =>
  css`
:host {
  position: relative;
  box-sizing: border-box;
  /* The scale (default 1) is the controller's \`size\` multiplier: width, padding,
     font-size and gap all scale by it, so the whole card grows/shrinks together. At the
     default 1 every value below computes to exactly the px/em written here. */
  width: min(calc(360px * ${scale}), calc(100vw - 40px));
  padding: calc(14px * ${scale}) calc(18px * ${scale})
    calc(14px * ${scale}) calc(22px * ${scale});
  background: ${theme.backgroundColor};
  color: ${theme.textColor};
  border-radius: ${theme.borderRadius};
  font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  font-size: calc(1em * ${scale});
  line-height: 1.5;
  box-shadow: ${theme.boxShadow};
  overflow: hidden;
  pointer-events: auto;
  transform: translateX(0);
  display: flex;
  align-items: center;
  gap: calc(12px * ${scale});
  /* Pin the card's minimum height to the affordance box plus the vertical padding, so a
     collapsed affordance can't shorten the card. Without this, a toast that is both
     sticky and non-dismissible — a loading toast, typically — drops .close-wrap out of
     this flex row entirely and ends up shorter than every other toast. */
  min-height: calc(${AFFORDANCE_SIZE} + 28px * ${scale});
  /* Let vertical scroll pass through while we own horizontal swipe. */
  touch-action: pan-y;
}

.accent {
  position: absolute;
  inset-inline-start: 0.25em;
  top: 0.25em;
  bottom: 0.25em;
  width: 4px;
  border-radius: 2em;
  background: ${theme.infoAccentColor};
}

:host([type="success"]) .accent {
  background: ${theme.successAccentColor};
}

:host([type="warn"]) .accent {
  background: ${theme.warnAccentColor};
}

:host([type="error"]) .accent {
  background: ${theme.errorAccentColor};
}

:host([type="loading"]) .accent {
  background: ${theme.loadingAccentColor};
}

.icon {
  flex: none;
  display: none;
  align-items: center;
  justify-content: center;
  color: ${theme.infoAccentColor};
}

:host([type="success"]) .icon {
  color: ${theme.successAccentColor};
}

:host([type="warn"]) .icon {
  color: ${theme.warnAccentColor};
}

:host([type="error"]) .icon {
  color: ${theme.errorAccentColor};
}

:host([type="loading"]) .icon {
  color: ${theme.loadingAccentColor};
}

/* Built-in severity icon: shown only when the policy opts in and the caller
   didn't provide their own (loading always opts in). */
:host([icon-mode="default"]) .icon {
  display: inline-flex;
}

.icon svg {
  display: block;
  width: 1.4em;
  height: 1.4em;
}

/* The loading spinner rotates; everything else is static. */
:host([type="loading"]) .icon svg {
  animation: toast-spin 0.75s linear infinite;
}

@keyframes toast-spin {
  to {
    transform: rotate(360deg);
  }
}

/* Caller-supplied icon (light-DOM slot): sized to match the built-in, but not
   tinted — a custom icon keeps its own colors. */
.icon-slot {
  flex: none;
  display: none;
  align-items: center;
  justify-content: center;
}

:host([icon-mode="custom"]) .icon-slot {
  display: inline-flex;
}

::slotted([slot="icon"]) {
  display: block;
  width: 1.4em;
  height: 1.4em;
}

slot {
  display: contents;
}

.content {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
}

::slotted([slot="title"]) {
  font-weight: 600;
  color: ${theme.titleColor};
}

::slotted([slot="content"]) {
  color: ${theme.messageColor};
}

/* Screen-reader-only severity prefix. Absolute so it never affects layout. */
::slotted([slot="severity"]) {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}

.actions {
  display: flex;
  flex-wrap: wrap;
  gap: calc(16px * ${scale});
  margin-top: calc(4px * ${scale});
}

:host(:not([has-actions])) .actions {
  display: none;
}

/* The action buttons are the package's buttons (as links); their colors by type come from the stack's stylesheet
   (see toastStackStyles): \`::slotted()\` does not reach a slotted element's parts. This element only lays them out
   via the slot above. */

/* AFFORDANCE_SIZE is the one size lever here: the ring fills this box via
   inset: 0 and scales with it through its viewBox units, .close is sized in percentages
   of it, and :host derives its min-height from it so collapsing this box never changes
   the card's height. */
.close-wrap {
  flex: none;
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  width: ${AFFORDANCE_SIZE};
  height: ${AFFORDANCE_SIZE};
  /* Pulls the affordance toward the card edge. Was -0.4em when the box was 2.4em with a
     2em button inset inside it; -0.2em keeps the same optical gap now the button fills
     the box. */
  margin-inline-end: -0.2em;
}

/* Non-dismissible + nothing to count down: the whole affordance collapses. */
:host([dismissible="false"][duration="Infinity"]) .close-wrap {
  display: none;
}

.progress-ring {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  transform: rotate(-90deg);
  pointer-events: none;
  display: block;
}

.progress-ring__value {
  fill: none;
  stroke-width: 2.5;
  stroke-linecap: round;
  /* r is chosen so the circumference is exactly 100 user units, so the dash
     values read as a simple 0..100 "percent remaining". */
  stroke-dasharray: 100;
  stroke-dashoffset: 0;
  stroke: ${theme.infoAccentColor};
  /* The duration is the toast's own, set inline on this element (attribute "duration"). */
  animation: toast-countdown 7000ms linear forwards;
}

/* Paused by the controller while the tab is hidden. */
:host([paused]) .progress-ring__value {
  animation-play-state: paused;
}

:host([type="success"]) .progress-ring__value {
  stroke: ${theme.successAccentColor};
}

:host([type="warn"]) .progress-ring__value {
  stroke: ${theme.warnAccentColor};
}

:host([type="error"]) .progress-ring__value {
  stroke: ${theme.errorAccentColor};
}

/* Freezes together with the JS auto-dismiss timer, which also pauses on hover and while
   the toast has the focus (a keyboard user on its way to an action). */
:host(:hover) .progress-ring__value,
:host(:focus-within) .progress-ring__value {
  animation-play-state: paused;
}

/* Toasts that stay (duration Infinity), incl. loading, have nothing to count down. */
:host([duration="Infinity"]) .progress-ring {
  display: none;
}

/* Hide the button (but keep the ring) when the user can't dismiss. */
:host([dismissible="false"]) .close {
  display: none;
}

@keyframes toast-countdown {
  to {
    stroke-dashoffset: 100;
  }
}

.close {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  /* Fills .close-wrap so that box stays the single size lever. */
  width: 100%;
  height: 100%;
  padding: 0;
  border: none;
  background: transparent;
  color: ${theme.closeButtonColor};
  cursor: pointer;
  border-radius: 50%;
  transition: color 150ms ease, background 150ms ease;
}

.close:hover {
  color: ${theme.closeButtonHoverColor};
  background: ${theme.closeButtonHoverBackgroundColor};
}

.close svg {
  display: block;
  width: 0.9em;
  height: 0.9em;
}

/* -------------------------------------------------------------------------
   Appearance variants (see ToastControllerOptions.appearance). Placed after the
   per-type rules above so they win on equal-specificity ties by source order.

   "solid": the whole card takes the severity accent as its background, with a
   light foreground (the theme's solidTextColor, default white). Good for e.g. white-on-red
   errors.
   ------------------------------------------------------------------------- */
:host([appearance="solid"]) {
  background: ${theme.infoAccentColor};
  color: ${theme.solidTextColor};
}

:host([appearance="solid"][type="success"]) {
  background: ${theme.successAccentColor};
}

:host([appearance="solid"][type="warn"]) {
  background: ${theme.warnAccentColor};
}

:host([appearance="solid"][type="error"]) {
  background: ${theme.errorAccentColor};
}

:host([appearance="solid"][type="loading"]) {
  background: ${theme.loadingAccentColor};
}

/* The whole card is the accent now, so the little stripe is redundant. */
:host([appearance="solid"]) .accent {
  display: none;
}

:host([appearance="solid"]) .icon,
:host([appearance="solid"]) ::slotted([slot="title"]),
:host([appearance="solid"]) ::slotted([slot="content"]) {
  color: ${theme.solidTextColor};
}

:host([appearance="solid"]) .close {
  color: ${theme.solidTextColor};
  opacity: 0.85;
}

:host([appearance="solid"]) .close:hover {
  color: ${theme.solidTextColor};
  opacity: 1;
  background: rgba(255, 255, 255, 0.18);
}

:host([appearance="solid"]) .progress-ring__value {
  stroke: ${theme.solidTextColor};
  opacity: 0.85;
}

/* "dark": a neutral dark card (--dark-background) with light text
   (--dark-text). Unlike "solid", the severity color is *kept* for the accent
   stripe, icon and countdown ring — so it reads as a dark-mode toast rather
   than a colored one. */
:host([appearance="dark"]) {
  background: ${theme.darkBackgroundColor};
  color: ${theme.darkTextColor};
}

:host([appearance="dark"]) ::slotted([slot="title"]),
:host([appearance="dark"]) ::slotted([slot="content"]) {
  color: ${theme.darkTextColor};
}

:host([appearance="dark"]) .close {
  color: ${theme.darkCloseButtonColor};
}

:host([appearance="dark"]) .close:hover {
  color: ${theme.darkTextColor};
  background: rgba(255, 255, 255, 0.1);
}

/* The dark appearance's accents (see darkAccent), per type. These tie on specificity with
   the per-type .accent / .icon / .progress-ring__value rules further up (the info ones),
   or beat them, so being below them makes them win. Keep them after those rules. */

:host([appearance="dark"]) .accent {
  background: ${darkAccent(theme.infoAccentColor)};
}

:host([appearance="dark"]) .icon {
  color: ${darkAccent(theme.infoAccentColor)};
}

:host([appearance="dark"]) .progress-ring__value {
  stroke: ${darkAccent(theme.infoAccentColor)};
}

:host([appearance="dark"][type="success"]) .accent {
  background: ${darkAccent(theme.successAccentColor)};
}

:host([appearance="dark"][type="success"]) .icon {
  color: ${darkAccent(theme.successAccentColor)};
}

:host([appearance="dark"][type="success"]) .progress-ring__value {
  stroke: ${darkAccent(theme.successAccentColor)};
}

:host([appearance="dark"][type="warn"]) .accent {
  background: ${darkAccent(theme.warnAccentColor)};
}

:host([appearance="dark"][type="warn"]) .icon {
  color: ${darkAccent(theme.warnAccentColor)};
}

:host([appearance="dark"][type="warn"]) .progress-ring__value {
  stroke: ${darkAccent(theme.warnAccentColor)};
}

:host([appearance="dark"][type="error"]) .accent {
  background: ${darkAccent(theme.errorAccentColor)};
}

:host([appearance="dark"][type="error"]) .icon {
  color: ${darkAccent(theme.errorAccentColor)};
}

:host([appearance="dark"][type="error"]) .progress-ring__value {
  stroke: ${darkAccent(theme.errorAccentColor)};
}

:host([appearance="dark"][type="loading"]) .accent {
  background: ${darkAccent(theme.loadingAccentColor)};
}

:host([appearance="dark"][type="loading"]) .icon {
  color: ${darkAccent(theme.loadingAccentColor)};
}

:host([appearance="dark"][type="loading"]) .progress-ring__value {
  stroke: ${darkAccent(theme.loadingAccentColor)};
}

@media (prefers-reduced-motion: reduce) {
  :host,
  .close {
    transition: none;
  }

  .progress-ring,
  :host([type="loading"]) .icon svg {
    animation: none;
  }
}
`;

const SHADOW_HTML = `
<style></style>
<span class="accent"></span>
<span class="icon" aria-hidden="true"></span>
<span class="icon-slot" aria-hidden="true"><slot name="icon"></slot></span>
<div class="content">
  <slot name="severity"></slot>
  <slot name="title"></slot>
  <slot name="content"></slot>
  <div class="actions"><slot name="action"></slot></div>
</div>
<div class="close-wrap">
  <svg class="progress-ring" viewBox="0 0 36 36" aria-hidden="true" focusable="false">
    <circle class="progress-ring__value" cx="18" cy="18" r="15.9155"></circle>
  </svg>
  <button class="close" type="button">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true" focusable="false">
      <line x1="6" y1="6" x2="18" y2="18"></line>
      <line x1="18" y1="6" x2="6" y2="18"></line>
    </svg>
  </button>
</div>
`;

// Resolved lazily on first controller creation so importing this module never
// touches the DOM (SSR-safe) and the element class only references HTMLElement
// when actually running in a browser. Returns the plain tag string; the renderer
// decide how to use it.
let tagCache: string | null = null;

// A toast's action: the package's button, as a link.
const actionButtonTag = createRegistry('toasts-button', () => class extends ButtonElement {});

// The shadow stylesheets of each stack container, by the look of its toasts (set by its
// controller: a look per provider the toasts belong to), and the shadow stylesheet of each
// theme, built once. The values are put straight into the CSS (no custom properties on the
// container, so nothing inherits into the slotted content).
const containerStyles = new WeakMap<Element, Map<string, string>>();
const shadowTexts = new WeakMap<ToastTheme, Map<string, string>>();

function shadowText(theme: ToastTheme, scale: string): string {
  let texts = shadowTexts.get(theme);
  if (texts === undefined) {
    texts = new Map();
    shadowTexts.set(theme, texts);
  }
  let text = texts.get(scale);
  if (text === undefined) {
    text = shadowStyles(theme, scale);
    texts.set(scale, text);
  }
  return text;
}

const defaultShadowText = (): string => shadowText(DEFAULT_TOAST_THEME, '1');

// Called by the controller whenever a look's theme or the card scale (the `size` option) is
// (re)applied: the toasts already in the stack take the new stylesheet at once, later ones
// on connect.
function setToastTheme(container: Element, look: string, theme: ToastTheme, scale: string): void {
  let looks = containerStyles.get(container);
  if (looks === undefined) {
    looks = new Map();
    containerStyles.set(container, looks);
  }
  looks.set(look, shadowText(theme, scale));
  if (tagCache) {
    container
      .querySelectorAll(tagCache)
      .forEach((host) => (host as unknown as { syncTheme(): void }).syncTheme());
  }
}

// A look no toast of the stack has any longer.
function forgetToastTheme(container: Element, look: string): void {
  containerStyles.get(container)?.delete(look);
}

// Pauses or resumes the countdown rings of a stack (the tab hidden or shown): the toasts in
// it at once, later ones on connect.
function setToastsPaused(container: Element, paused: boolean): void {
  container.toggleAttribute('data-paused', paused);
  if (tagCache) {
    container
      .querySelectorAll(tagCache)
      .forEach((host) => host.toggleAttribute('paused', paused));
  }
}

function ensureElementRegistered(): string {
  if (tagCache) {
    return tagCache;
  }

  class ToastElement extends HTMLElement {
    #button: HTMLButtonElement | null = null;
    #styleEl: HTMLStyleElement | null = null;
    #styleText: string | null = null;
    #iconEl: HTMLElement | null = null;
    #ringEl: SVGElement | null = null;

    // Swipe state.
    #dragging = false;
    #dragStartX = 0;
    #dx = 0;
    #swipeDir: 'left' | 'right' | null = null;
    // A swipe starts with a move; a press held still first selects text instead.
    #moved = false;
    #pressTimer: number | undefined;

    constructor() {
      super();
      const root = this.attachShadow({ mode: 'open' });
      root.innerHTML = SHADOW_HTML;
      this.#styleEl = root.querySelector<HTMLStyleElement>('style');
      this.#button = root.querySelector<HTMLButtonElement>('button.close');
      this.#iconEl = root.querySelector<HTMLElement>('.icon');
      this.#ringEl = root.querySelector<SVGElement>('.progress-ring__value');
      this.#button?.addEventListener('click', () => this.#emitDismiss());

      this.addEventListener('pointerdown', this.#onPointerDown);
      this.addEventListener('pointermove', this.#onPointerMove);
      this.addEventListener('pointerup', this.#onPointerUp);
      this.addEventListener('pointercancel', this.#onPointerUp);
    }

    connectedCallback(): void {
      // The stack's live regions announce the toasts.
      this.setAttribute('role', 'none');
      this.syncTheme();
    }

    // The stylesheet of the stack this toast is in (the defaults outside one), and its
    // paused state.
    syncTheme(): void {
      const container = this.closest('.toasts-container');
      const text = (container && containerStyles.get(container)?.get(this.dataset.look ?? ''))
        ?? defaultShadowText();
      if (text !== this.#styleText && this.#styleEl) {
        this.#styleText = text;
        this.#styleEl.textContent = text;
      }
      this.toggleAttribute('paused', container?.hasAttribute('data-paused') ?? false);
    }

    #emitDismiss(): void {
      this.dispatchEvent(
        new CustomEvent(DISMISS_EVENT, { bubbles: true, composed: true }),
      );
    }

    static get observedAttributes(): string[] {
      return ['dismiss-label', 'duration', 'type'];
    }

    attributeChangedCallback(
      name: string,
      _oldValue: string | null,
      value: string | null,
    ): void {
      if (name === 'dismiss-label') {
        this.#button?.setAttribute('aria-label', value ?? '');
      } else if (name === 'duration') {
        // A duration change on a persistent host (e.g. loading -> success via
        // update/promise) must restart the countdown from full, otherwise the
        // already-"finished" forwards animation leaves an empty ring.
        const finite = value !== null && value !== 'Infinity';
        if (finite && this.#ringEl) {
          this.#ringEl.style.animation = 'none';
          void this.#ringEl.getBoundingClientRect();
          this.#ringEl.style.animation = '';
        }
        // The ring's duration, inline on the ring in the shadow root (after the restart,
        // which clears the inline animation): it never meets the slide transform the
        // controller writes to the host's style.
        this.#ringEl?.style.setProperty('animation-duration', `${finite ? value : '0'}ms`);
      } else if (name === 'type' && this.#iconEl) {
        // Swap in the severity icon. Decorative only (aria-hidden), since the
        // severity is already conveyed by the live region + the sr-only prefix.
        const icon = value
          ? TOAST_ICONS[value as ToastType]
          : undefined;
        this.#iconEl.innerHTML = icon ?? '';
      }
    }

    // --- swipe-to-dismiss ---------------------------------------------------
    // Only toward the anchored edge (matching the exit slide's direction, read
    // from the container's data-swipe). Buttons and non-dismissible hosts are
    // exempt. On release past threshold we just emit the dismiss event and let
    // the core run its normal slide-out from wherever the finger left off.
    // Touch and pen only: a mouse drag selects the text (the close button and Escape
    // close the toast). A long press without a move selects text too, and its handles
    // must not drag the toast.

    #onPointerDown = (event: PointerEvent): void => {
      if (event.pointerType === 'mouse') {
        return;
      }
      // A press on the close button (which lives in the shadow root) or a slotted action
      // button must not start a swipe — doing so captures the pointer and swallows the
      // button's click. For shadow-internal presses `event.target` is retargeted to the
      // host, so `event.target.closest("button")` misses the close button; consult the
      // composed path instead (pointer events are composed), which pierces the shadow root.
      if (
        event
          .composedPath()
          .some((node) => node instanceof HTMLElement && (node.tagName === 'BUTTON' || node instanceof ButtonElement))
      ) {
        return;
      }
      if (this.getAttribute('dismissible') === 'false') {
        return;
      }
      const dir = this.closest<HTMLElement>('.toasts-container')?.dataset
        .swipe;
      if (dir !== 'left' && dir !== 'right') {
        return;
      }
      this.#swipeDir = dir;
      this.#dragging = true;
      this.#dx = 0;
      this.#moved = false;
      this.#dragStartX = event.clientX;
      window.clearTimeout(this.#pressTimer);
      this.#pressTimer = window.setTimeout(() => {
        if (!this.#moved) {
          this.#dragging = false;
        }
      }, LONG_PRESS_MS);
    };

    #onPointerMove = (event: PointerEvent): void => {
      if (!this.#dragging) {
        return;
      }
      let dx = event.clientX - this.#dragStartX;
      if (!this.#moved) {
        if (Math.abs(dx) < SWIPE_SLOP_PX) {
          return;
        }
        this.#moved = true;
        window.clearTimeout(this.#pressTimer);
        this.style.transition = 'none';
      }
      // Clamp to the anchored direction so an "away" drag doesn't pull it out.
      dx = this.#swipeDir === 'right' ? Math.max(0, dx) : Math.min(0, dx);
      this.#dx = dx;
      const width = this.offsetWidth || 1;
      const progress = Math.min(1, Math.abs(dx) / width);
      this.style.transform = `translateX(${dx}px)`;
      this.style.opacity = String(1 - progress * 0.6);
    };

    #onPointerUp = (): void => {
      window.clearTimeout(this.#pressTimer);
      if (!this.#dragging) {
        return;
      }
      this.#dragging = false;
      if (!this.#moved) {
        return;
      }
      const width = this.offsetWidth || 1;
      const threshold = Math.max(60, width * 0.3);
      if (Math.abs(this.#dx) > threshold) {
        this.#emitDismiss();
      } else {
        // Snap back.
        this.style.transition = 'transform 200ms ease, opacity 200ms ease';
        this.style.transform = '';
        this.style.opacity = '';
      }
    };
  }

  tagCache = createRegistry('toasts-toast', () => ToastElement)();
  return tagCache;
}

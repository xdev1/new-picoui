// -------------------------------------------------------------------
// The presentational dialog custom element and its lazy registration (the mount layer
// that bridges it to the controller: mount.ts).
// -------------------------------------------------------------------
//
// The element owns the shell and the chrome; it never builds caller content. Everything
// projected through a named slot is rendered by the renderer (see renderer.ts)
// straight into the element's light DOM, so Lit/React reconcile it and an <input> the
// user has typed into survives an update. The element's only content entry point is the
// `props` property.

import type { I18nAdapter } from '../../../index.js';
import { ButtonElement } from '../../button/button-element.js';
import { CheckboxElement } from '../../checkbox/checkbox-element.js';
import { createRegistry } from '../../shared/registry.js';
import { UiConfigLink } from '../../shared/ui-config.js';
import { constant } from '../../shared/utils.js';
import { deepActiveElement, h, parseSvg } from '../dom.js';
import type { DialogProps } from '../spec.js';
import type { DialogButtonView } from '../view.js';
import {
  alertIconSvg,
  checkIconSvg,
  chevronIconSvg,
  closeIconSvg,
  confirmIconSvg,
  copyIconSvg,
  maximizeIconSvg,
  noteIconSvg,
  restoreIconSvg,
} from './icons.js';
import { lockBackgroundScroll, unlockBackgroundScroll } from './scroll-lock.js';
import {
  CLOSE_ANIMATION_FALLBACK_MS,
  COPIED_SHOW_MS,
  DETAILS_TOGGLE_ANIM_MS,
  DIALOG_GROW_ANIM_MS,
  dialogStyleSheet,
  QUESTION_MORPH_ANIM_MS,
  REJECT_MESSAGE_ANIM_MS,
  SPINNER_DROP_ANIM_MS,
  SPINNER_SWAP_OUT_MS,
  SWAP_OUT_MS,
} from './styles.js';

export type { Dialog };
export { dialogElementTag };

// How many frames focusFirstInvalid() lets the caller's re-render settle before reading
// aria-invalid off the form. Three is a frame past where React lands in practice, and
// still soon enough (~48ms) that the focus move reads as part of the click.
const FOCUS_INVALID_FRAMES = 3;

// -------------------------------------------------------------------
// # Reading the renderer's light DOM
// -------------------------------------------------------------------

// The renderer renders one wrapper element per slot, and — because a fixed template with
// static bindings is what lets frameworks diff rather than rebuild — it renders every
// wrapper whether or not the slot has a value. So "is this slot filled?" can't be read
// from the wrapper's presence; it has to be read from its contents.
function slotWrapper(host: Element, name: string): Element | null {
  return host.querySelector(`:scope > [slot="${name}"]`);
}

// Emptiness has to tolerate a framework's own bookkeeping nodes: lit-html leaves marker
// comments inside an empty wrapper, and comments are neither elements nor text.
function hasContent(wrapper: Element | null): boolean {
  if (!wrapper) {
    return false;
  }
  return wrapper.childElementCount > 0 || (wrapper.textContent ?? '').trim() !== '';
}

// Whether a slot holds plain text rather than markup. Only text gets `white-space:
// pre-line` (see the `pre-line` class in styles.ts), which is what turns "\n" in a
// caller's string into a line break. Applying it to markup would be wrong: a Lit or JSX
// template is full of source-formatting newlines that must stay collapsed.
function isTextOnly(wrapper: Element | null): boolean {
  return wrapper != null && wrapper.childElementCount === 0;
}

// A default header button is an icon only: its name for assistive technology, and its tooltip.
function labelIconButton(button: HTMLElement, label: string): void {
  if (button.getAttribute('aria-label') !== label) {
    button.setAttribute('aria-label', label);
    button.setAttribute('title', label);
  }
}

function reducedMotion(): boolean {
  return matchMedia('(prefers-reduced-motion: reduce)').matches;
}

// The body's slots, each in a part of its own (see #buildChrome).
const BODY_PARTS = constant(['intro', 'content', 'outro']);
// Every part of the body that holds a slot: those, and the details (a <details> of its own).
const SLOT_PARTS = constant([...BODY_PARTS, 'details']);

// -------------------------------------------------------------------
// # Lazy element registration + per-instance CSS scope
// -------------------------------------------------------------------

// The `Dialog` class is never registered itself: on first use a subclass of it is, under an internal tag
// (`internal-dialogs-dialog-1`). All dialogs share that one tag. Its buttons and its checkbox are this package's
// elements, registered the same way.
const dialogElementTag = createRegistry('dialogs-dialog', () => class extends Dialog {});

const buttonTag = createRegistry('dialogs-button', () => class extends ButtonElement {});

const checkboxTag = createRegistry('dialogs-checkbox', () => class extends CheckboxElement {});

// Each dialog instance gets a unique CSS scope class of its tag (unique per library load) and a per-instance counter,
// so a caller's (unscoped) `styles` can be nested under it without leaking to other dialogs, or to another copy of
// this library elsewhere on the page.
let scopeInstanceCounter = 0;

// Resolve the custom-element base class in a no-DOM-safe way. `HTMLElement` only exists in
// a browser; when this module is merely *imported* during a server/SSR pass (e.g. Next.js
// evaluating the module graph), it's undefined, so fall back to a dummy base. The dialog is
// never instantiated server-side — this only keeps `import` from throwing. In a browser the
// real `HTMLElement` is used.
const DialogElementBase: typeof HTMLElement = typeof HTMLElement !== 'undefined'
  ? HTMLElement
  : (class {} as unknown as typeof HTMLElement);

/**
 * The presentational dialog element: a native `<dialog>` shell in a shadow root, with
 * caller content projected through named slots — `icon`, `title`, `subtitle`, `intro`,
 * `content`, `outro`, `note`, plus `action` / `close` for overridden chrome. All of that
 * light DOM is written by the renderer; the element only provides the holes and the
 * behavior around them (the note collapse, the loading state, validate/submit, focus).
 *
 * A single `<dialog>` node is reused across a scope: it grows in on first show and, for
 * each subsequent view, fades the current box out and grows the new one back in without
 * ever calling `close()` — so the modal backdrop stays up for the whole scope.
 *
 * Content is light DOM, so caller `styles` are injected as a light `<style>` scoped under
 * this instance's unique class (`scopeClass`) via CSS nesting; shadow chrome stays scoped
 * by the shadow root as usual.
 *
 * Internal: never `customElements.define`d itself, the library registers a subclass lazily
 * (see `dialogElementTag`).
 */
class Dialog extends DialogElementBase {
  /** Unique per instance; used both as the host class and to scope caller `styles`. */
  readonly scopeClass = `__${this.localName}-${++scopeInstanceCounter}__`;

  #dialog!: HTMLDialogElement;

  #spinnerOnly = false;
  #closing = false;
  #scrollLocked = false;
  #exitAnim: Animation | null = null;
  // Set by beginSwap(): the next props render is the arriving dialog and has to grow in.
  #growPending = false;

  // The shadow chrome, built once and then reconciled in place. Rebuilt per render, a
  // button would lose its node identity and with it the focus, and the note region its
  // animation state.
  #contentEl: HTMLElement | null = null; // .dialog-content
  #headerEl!: HTMLElement;
  #iconEl!: HTMLElement;
  #titleEl!: HTMLElement;
  #subtitleEl!: HTMLElement;
  #partEls = new Map<string, HTMLElement>(); // intro / content / outro / details
  // The details (see DialogViewConfig.details): a native <details>, its <summary> the toggle.
  #detailsEl: HTMLDetailsElement | null = null;
  // The bar of a progress dialog (see DialogProps.progress) with its status line below, the
  // bar, its fill and the line.
  #progressPartEl!: HTMLElement;
  #progressEl!: HTMLElement;
  #progressFillEl!: HTMLElement;
  #progressStatusEl!: HTMLElement;
  #detailsLabelEl!: HTMLElement;
  // The part whose height animates when the details open or close, and that animation.
  #detailsClipEl!: HTMLElement;
  #detailsAnim: Animation | null = null;
  // The copy button, its icon and text, and the timer that turns "Copied" back.
  #copyIconEl!: HTMLElement;
  #copyTextEl!: HTMLElement;
  #copiedTimer: ReturnType<typeof setTimeout> | null = null;
  #copyLabels = { copy: '', copied: '' };
  #actionsEl!: HTMLElement;
  // The footer's checkbox: the opt-out ("Don't ask again", see DialogProps.optOut) or a
  // form's "Create another" (DialogProps.createAnother), never both. Its place in the
  // footer, and in it the checkbox. Its state is the controller's.
  #checkBoxEl!: HTMLElement;
  #checkEl!: CheckboxElement;
  #noteRegionEl!: HTMLElement;
  #bodyEl!: HTMLElement;
  #noteInstant = false;
  // The header's stand-ins while a question replaces the content (shown by data-asking).
  #askIconEl!: HTMLElement;
  #askTitleEl!: HTMLElement;
  // A question (FormAttempt.ask) is asked, and where the focus was before it.
  #asking = false;
  #focusBeforeQuestion: HTMLElement | null = null;
  // The body's scroll position before the question (the hidden body loses it, see #syncQuestion).
  #scrollBeforeQuestion = 0;

  #closeEl: HTMLElement | null = null;
  // The Maximize/Restore button (see DialogConfig.maximizable): null while the dialog has
  // none, else the button, kept across its two states so it keeps the focus when clicked.
  #maximizeEl: HTMLElement | null = null;
  // The two header buttons, after the titles: Maximize/Restore, then close.
  #headerButtonsEl!: HTMLElement;
  #headerActionsEl!: HTMLElement;

  #buttonEls: ButtonElement[] = [];
  #buttonViews: readonly DialogButtonView[] = [];

  #defaultButtonIndex: number | null = null;
  #hasForm = false;
  // The form's validity by the browser's constraints as last reported (see
  // #reportValidity), `null` before the first report of a dialog.
  #reportedValid: boolean | null = null;
  #isDrawer = false;

  // Note state (see FormAttempt.reject). The *content* is spec state owned by
  // the controller and rendered into the note; the element only owns the box, its
  // collapse animation, and the dismissal gesture.
  #noteShown = false;
  #noteDismissing = false;
  #noteTitleEl: HTMLElement | null = null;
  #noteTextEl: HTMLElement | null = null;
  #noteBoxEl: HTMLElement | null = null;
  #noteIconEl: HTMLElement | null = null;
  #noteTone: 'error' | 'question' | null = null;
  #note: { title?: string; message: string } | null = null;
  #noteAnim: Animation | null = null;
  // The change between the form and a question (see #morphQuestion): its content's fade.
  #morphAnim: Animation | null = null;

  // The latest props and whether their render is queued (see `set props`).
  #pendingProps: DialogProps | null = null;
  #updateQueued = false;

  #busy = false;
  #focusBeforeBusy: HTMLElement | null = null;
  #styleEl: HTMLStyleElement | null = null;
  // The theme and the adapter of the nearest provider (the default theme and English without one): the chrome's
  // stylesheet has the theme's values in it (see styles.ts); the texts are the controller's to read (`i18n`), which
  // renders again when they change (`dialog-config-change`).
  readonly #link = new UiConfigLink({
    config: () => this.#configure(),
    texts: () => this.#emit('dialog-config-change'),
  });

  constructor() {
    super();
    const root = this.attachShadow({ mode: 'open' });
    root.adoptedStyleSheets = [dialogStyleSheet(this.#link.theme)];

    // Belt and braces for the presence checks below. The renderer that adds or removes a
    // slot wrapper (rather than refilling a fixed one) changes the host's children without
    // any help from `props`, and slotchange is the only notification for that. It bubbles
    // within the shadow root, so one listener covers every slot, including chrome rebuilt
    // later.
    root.addEventListener('slotchange', () => {
      if (this.#contentEl) {
        this.#syncSlotPresence();
        this.#evaluateNote();
      }
    });

    // A single, stable <dialog> node reused across the scope, so showModal() state and
    // the `cancel` listener survive every content swap.
    this.#dialog = h('dialog', {
      onkeydown: this.#onKeyDown,
    }) as HTMLDialogElement;
    this.#dialog.addEventListener('cancel', (ev) => {
      ev.preventDefault();
      this.#emit('dialog-cancel');
    });
    root.appendChild(this.#dialog);
  }

  connectedCallback(): void {
    this.classList.add(this.scopeClass);
    this.#link.connect(this);
  }

  /** The adapter of the nearest provider, for the controller's texts. */
  get i18n(): I18nAdapter | undefined {
    return this.#link.i18n;
  }

  // Another theme or adapter (a provider's change, or the dialog met its provider).
  #configure(): void {
    this.shadowRoot!.adoptedStyleSheets = [dialogStyleSheet(this.#link.theme)];
    this.#emit('dialog-config-change');
  }

  disconnectedCallback(): void {
    this.#link.disconnect();
    if (this.#copiedTimer) {
      clearTimeout(this.#copiedTimer);
      this.#copiedTimer = null;
    }
    if (this.#scrollLocked) {
      this.#scrollLocked = false;
      unlockBackgroundScroll();
    }
    if (this.#styleEl) {
      this.#styleEl.remove();
      this.#styleEl = null;
    }
  }

  // ---- The renderer's entry point --------------------------------------------------
  // The renderer renders the host and all of its light DOM, then assigns this. The work is
  // deferred to a microtask for two reasons: repeated assignments coalesce into one
  // render, and the element's children are guaranteed to be in place by the time the
  // chrome reads them (a framework commits host properties before children, but both
  // within one synchronous render).
  //
  // This never touches light DOM — that belongs to the renderer.
  set props(next: DialogProps) {
    this.#pendingProps = next;
    if (this.#updateQueued) {
      return;
    }
    this.#updateQueued = true;
    queueMicrotask(() => this.#performUpdate());
  }

  get props(): DialogProps | null {
    return this.#pendingProps;
  }

  /**
   * Fade the box that is currently on screen out, resolving once it is gone. The mount
   * layer awaits this before letting the renderer render the next dialog of a scope: the
   * light DOM belongs to the renderer, so the only way to keep the crossfade honest is to
   * hold the new content back until the old box has finished leaving.
   *
   * Resolves immediately when nothing is on screen yet (the first dialog just grows in).
   */
  beginSwap(): Promise<void> {
    const dialog = this.#dialog;
    if (!dialog.open || this.#closing) {
      return Promise.resolve();
    }
    return new Promise<void>((resolve) => {
      const exit = dialog.animate(
        reducedMotion()
          ? [{ opacity: 1 }, { opacity: 0 }]
          : [
            { opacity: 1, transform: 'scale(1)' },
            { opacity: 0, transform: 'scale(0.97)' },
          ],
        {
          duration: this.#spinnerOnly ? SPINNER_SWAP_OUT_MS : SWAP_OUT_MS,
          easing: 'ease-in',
          fill: 'forwards',
        },
      );
      this.#exitAnim = exit;
      this.#growPending = true;
      // The note belongs to the dialog that is leaving; drop it without a
      // collapse, since the whole box is fading out anyway.
      this.#resetNote();
      this.#reportedValid = null;
      // Every dialog starts with its details closed, also the next one of a scope.
      const done = (): void => {
        this.#closeDetails();
        resolve();
      };
      exit.onfinish = done;
      exit.oncancel = done;
    });
  }

  getForm(): HTMLFormElement | null {
    return this.querySelector('form');
  }

  /**
   * Play the exit animation and close the modal. The element does *not* take itself out
   * of the DOM: it is the renderer's node now, and pulling it out from under React (which
   * would then fail to remove a child it no longer has) is exactly the kind of shared
   * ownership the renderer contract exists to avoid. The mount layer unmounts the renderer
   * and drops the container.
   */
  async closeDialog(): Promise<void> {
    const dialog = this.#dialog;
    if (this.#closing) {
      return;
    }
    this.#closing = true;
    dialog.classList.add('closing');

    await Promise.race([
      new Promise<void>((res) => dialog.addEventListener('animationend', () => res(), { once: true })),
      new Promise<void>((res) => setTimeout(res, CLOSE_ANIMATION_FALLBACK_MS)),
    ]);

    dialog.close();
  }

  // ---- internals ----

  // The element reports outward with events rather than taking callback properties: it is
  // exported as a custom element, so `dialog-close` / `dialog-cancel` work from plain HTML
  // and from any framework's template. The mount layer routes them back to the current spec's props.
  #emit(
    type:
      | 'dialog-close'
      | 'dialog-cancel'
      | 'dialog-note-dismiss'
      | 'dialog-toggle-maximize'
      | 'dialog-config-change',
  ): void {
    this.dispatchEvent(
      new CustomEvent(type, { bubbles: true, composed: true }),
    );
  }

  #performUpdate(): void {
    this.#updateQueued = false;
    const props = this.#pendingProps;
    if (!props) {
      return;
    }

    if (props.spinnerOnly) {
      this.#showSpinner(props.loadingLabel);
    } else {
      // A question comes or goes (see #morphQuestion).
      const morph = this.#dialog.open && props.asking !== this.#asking;
      this.#applyProps(props);
      this.#syncChrome(props);
      if (this.#dialog.firstChild !== this.#contentEl) {
        this.#dialog.replaceChildren(this.#contentEl!);
      }
      if (morph) {
        this.#morphQuestion();
      }
      this.#reportValidity();
    }

    if (!this.#dialog.open) {
      this.#show();
    } else if (this.#growPending) {
      this.#growPending = false;
      this.#growIn();
      this.#focusInitial();
    }
  }

  // The round placeholder shown while a scope has nothing to display yet. It goes through
  // props like everything else, so the same element (and the same open <dialog>, and so
  // the same backdrop) carries on into the first real dialog.
  #showSpinner(label: string): void {
    this.#spinnerOnly = true;
    this.removeAttribute('data-maximized');
    this.#dialog.classList.add('spinner-dialog');
    this.#dialog.setAttribute('aria-label', label);
    this.#dialog.removeAttribute('aria-labelledby');
    this.#dialog.removeAttribute('aria-describedby');
    this.#dialog.replaceChildren(
      h('div', {
        class: 'dialog-spinner',
        role: 'status',
        'aria-label': label,
      }),
    );
  }

  // Show the dialog for the first time: open the modal, lock scroll, grow it in, focus.
  #show(): void {
    if (this.#dialog.open) return;
    this.#growPending = false;
    this.#dialog.showModal();
    this.#scrollLocked = true;
    lockBackgroundScroll();
    this.#growIn();
    this.#focusInitial();
  }

  // The single entrance animation: grow the box in from nothing. Used for the spinner
  // placeholder, the first real dialog, and every in-scope swap alike. Drawers are the
  // exception — an edge panel that scales up from nothing reads wrong, so it slides.
  #growIn(): void {
    const box = this.#dialog;
    // Transforms have no logical equivalent, so the slide direction comes from the writing
    // direction (the exit keyframe has the same two cases, see styles.ts).
    let offscreen = '100%';
    if (this.#isDrawer) {
      offscreen = getComputedStyle(this).direction === 'rtl' ? '-100%' : '100%';
    }
    // The spinner placeholder drops in from slightly above and settles; real dialogs
    // (and in-scope swaps) grow in from nothing. A drawer is a pure slide — no
    // fade, so it reads as a panel arriving rather than a box appearing.
    const keyframes = this.#growKeyframes(offscreen);
    box.animate(keyframes, {
      duration: this.#spinnerOnly ? SPINNER_DROP_ANIM_MS : DIALOG_GROW_ANIM_MS,
      easing: 'cubic-bezier(0.2, 0, 0, 1)',
    });
    // Clear the finished swap fade-out (fill: forwards) only after grow-in is on top of
    // the animation stack, so removing its held value causes no one-frame flash.
    this.#exitAnim?.cancel();
    this.#exitAnim = null;
  }

  #growKeyframes(offscreen: string): Keyframe[] {
    // Reduced motion: a fade only, nothing grows, slides or drops.
    if (reducedMotion()) {
      return [{ opacity: 0 }, { opacity: 1 }];
    }
    if (this.#isDrawer) {
      return [{ transform: `translateX(${offscreen})` }, { transform: 'translateX(0)' }];
    }
    if (this.#spinnerOnly) {
      return [
        { transform: 'translateY(-3em)', opacity: 0 },
        { transform: 'translateY(0)', opacity: 1 },
      ];
    }
    return [
      { transform: 'scale(0)', opacity: 0 },
      { transform: 'scale(1)', opacity: 1 },
    ];
  }

  // The change between the form and a question in its place (both ways): the box takes its
  // new size at once, its content is gone for a moment and then fades in, like a fade out and
  // in. No scrollbars while it runs (data-morphing, see the styles). None with reduced motion.
  #morphQuestion(): void {
    this.#morphAnim?.cancel();
    this.#morphAnim = null;
    this.removeAttribute('data-morphing');
    if (reducedMotion()) {
      return;
    }
    const anim = this.#contentEl!.animate(
      [{ opacity: 0 }, { opacity: 0, offset: 0.3 }, { opacity: 1 }],
      { duration: QUESTION_MORPH_ANIM_MS, easing: 'ease-out' },
    );
    this.#morphAnim = anim;
    this.setAttribute('data-morphing', '');
    // A canceled one leaves the attribute to the next morph (or none).
    anim.onfinish = () => {
      if (this.#morphAnim === anim) this.removeAttribute('data-morphing');
    };
  }

  // Everything derived from DialogProps: host state, theme, aria and the caller
  // stylesheet. Deliberately touches no light DOM.
  #applyProps(props: DialogProps): void {
    this.#spinnerOnly = false;

    this.#dialog.classList.remove('spinner-dialog');
    this.#dialog.setAttribute('aria-labelledby', 'dialog-title');
    this.#dialog.setAttribute('aria-describedby', 'dialog-body');
    this.#dialog.removeAttribute('aria-label');

    this.setAttribute('data-dialog-type', props.dialogType);
    this.toggleAttribute('data-critical', props.critical);
    this.#defaultButtonIndex = props.defaultButtonIndex;
    this.#hasForm = props.hasForm;
    this.setAttribute('data-surface', props.surface);
    this.setAttribute('data-width', props.width);
    // Only a maximizable dialog can be maximized (the styles key on this alone).
    this.toggleAttribute('data-maximized', props.maximizable && props.maximized);
    this.#isDrawer = props.surface === 'drawer';
    this.#buttonViews = props.buttons;

    this.#applyCallerStyles(props.styles);
  }

  // Scope the caller's (unscoped) CSS under this instance's class via CSS nesting, so
  // multiple dialogs — even from different library versions — can't collide. Removed on
  // close (see disconnectedCallback). NOTE: top-level @keyframes/@font-face in `styles`
  // can't be nested; wrap-scoping targets ordinary selectors (incl. nested @media).
  #applyCallerStyles(cssText: string | null): void {
    if (!cssText) {
      if (this.#styleEl) {
        this.#styleEl.remove();
        this.#styleEl = null;
      }
      return;
    }
    // Into the root the dialog is mounted in: its shadow root (a head style would not reach
    // the content there), or the document's head.
    if (!this.#styleEl) {
      this.#styleEl = document.createElement('style');
      const root = this.getRootNode();
      (root instanceof ShadowRoot ? root : document.head).append(this.#styleEl);
    }
    this.#styleEl.textContent = `.${this.scopeClass} { ${cssText} }`;
  }

  // ---- Shadow chrome ---------------------------------------------------------------

  // Build the chrome once. Everything caller-supplied is a hole; nothing here depends on
  // a particular view, so the same tree serves every dialog of a scope.
  #buildChrome(): void {
    this.#iconEl = h('div', { id: 'icon', hidden: true }, h('slot', { name: 'icon' }));
    this.#titleEl = h(
      'span',
      { class: 'title', id: 'dialog-title' },
      h('slot', { name: 'title' }),
    );
    this.#subtitleEl = h(
      'span',
      { class: 'subtitle' },
      h('slot', { name: 'subtitle' }),
    );

    this.#askIconEl = h('div', { id: 'ask-icon' });
    this.#askTitleEl = h('span', { class: 'title ask-title' });

    this.#headerButtonsEl = h('div', { class: 'header-buttons' });
    // The app's own controls, before the close button.
    this.#headerActionsEl = h(
      'div',
      { class: 'header-actions', hidden: true },
      h('slot', { name: 'headerActions' }),
    );
    this.#headerEl = h(
      'div',
      { class: 'header' },
      this.#iconEl,
      this.#askIconEl,
      h('div', { class: 'titles' }, this.#titleEl, this.#subtitleEl, this.#askTitleEl),
      this.#headerActionsEl,
      this.#headerButtonsEl,
    );

    // Each body slot gets its own shadow-side part, so an empty one can be taken out of
    // the flex flow — otherwise the always-rendered wrapper of an absent `intro` would
    // still claim the body's row gap. Shadow-side, because styling a slotted node is not
    // an option: any rule in the outer tree beats ::slotted() regardless of specificity.
    const part = (name: string): HTMLElement => {
      const el = h(
        'div',
        { class: 'part', 'data-part': name },
        h('slot', { name }),
      );
      this.#partEls.set(name, el);
      return el;
    };

    // The details, collapsed below the other parts: a native <details>, so the toggle is a
    // real disclosure (keyboard, screen readers) without script.
    // The toggle's click is ours (see #toggleDetails), so the opening can be animated.
    this.#detailsLabelEl = h('span', null);
    this.#detailsClipEl = h(
      'div',
      { class: 'details-clip' },
      h('div', { class: 'details-body' }, h('slot', { name: 'details' })),
    );
    this.#detailsEl = h(
      'details',
      {
        class: 'part details',
        'data-part': 'details',
        // Opened by the browser itself (find in page): the chevron follows.
        ontoggle: () => {
          if (!this.#detailsAnim) {
            this.#detailsEl!.toggleAttribute('data-expanded', this.#detailsEl!.open);
          }
        },
      },
      h(
        'summary',
        { class: 'details-toggle', onclick: this.#toggleDetails },
        h('span', { class: 'details-chevron', 'aria-hidden': 'true' }, parseSvg(chevronIconSvg)),
        this.#detailsLabelEl,
      ),
      this.#buildCopyButton(),
      this.#detailsClipEl,
    );
    this.#partEls.set('details', this.#detailsEl);

    // Named by the dialog's title; its value for assistive technology in percent.
    this.#progressFillEl = h('div', { class: 'progress-fill' });
    this.#progressEl = h(
      'div',
      {
        class: 'progress',
        role: 'progressbar',
        'aria-labelledby': 'dialog-title',
        'aria-valuemin': '0',
        'aria-valuemax': '100',
      },
      this.#progressFillEl,
    );
    this.#progressStatusEl = h('div', { class: 'progress-status' });
    this.#progressPartEl = h('div', { class: 'progress-part' }, this.#progressEl, this.#progressStatusEl);

    const body = h(
      'div',
      {
        class: 'body',
        id: 'dialog-body',
        oninput: () => {
          this.#dismissNote();
          this.#reportValidity();
        },
        onchange: () => this.#reportValidity(),
      },
      BODY_PARTS.map(part),
      this.#progressPartEl,
      this.#detailsEl,
    );

    // Collapsed with a class rather than `hidden`, deliberately: `role="alert"` only
    // announces a change to a region that is in the accessibility tree, and `hidden`
    // takes it out. Zero height with overflow clipped keeps it there, so filling it
    // reads as a live-region update — which is exactly what a reject is.
    this.#noteRegionEl = h('div', {
      class: 'note-region collapsed',
      role: 'alert',
    });
    this.#actionsEl = h('div', { class: 'action-buttons' });
    this.#bodyEl = body;

    this.#checkEl = h<CheckboxElement>(checkboxTag(), {
      class: 'check',
      onchange: () =>
        this.dispatchEvent(
          new CustomEvent('dialog-check-change', {
            detail: this.#checkEl.checked,
            bubbles: true,
            composed: true,
          }),
        ),
    });
    this.#checkBoxEl = h('div', { class: 'check-box' }, this.#checkEl);

    const footer = h(
      'div',
      { class: 'footer' },
      // Above the action buttons and below the divider line (the footer's top border).
      this.#noteRegionEl,
      // The opt-out at the start, the buttons at the end; in a narrow dialog the opt-out on
      // a line above them.
      h('div', { class: 'footer-row' }, this.#checkBoxEl, this.#actionsEl),
    );

    this.#contentEl = h(
      'div',
      { class: 'dialog-content' },
      this.#headerEl,
      body,
      footer,
    );
  }

  #syncChrome(props: DialogProps): void {
    if (!this.#contentEl) {
      this.#buildChrome();
    }
    // A question in place of the content appears and goes at once, without the note's grow
    // and collapse.
    this.#noteInstant = props.asking || this.hasAttribute('data-asking');
    this.#syncMaximizeButton(props);
    this.#syncCloseButton(props);
    this.#syncActionButtons(props);
    this.#syncProgress(props);
    this.#syncCheck(props);
    this.#syncNoteChrome(props);
    this.#detailsLabelEl.textContent = props.detailsLabel;
    this.#copyLabels = { copy: props.copyLabel, copied: props.copiedLabel };
    this.#copyTextEl.textContent = this.#copiedTimer ? props.copiedLabel : props.copyLabel;
    this.#syncSlotPresence();
    this.#evaluateNote();
    this.#syncBusy(props);
    this.#syncQuestion(props);
  }

  // While a question is asked (its text is the note), the body cannot be edited and the
  // focus is on its safe answer (the cancel-role button, see #defaultButtonElement);
  // afterwards it goes back to where it was. After #syncBusy, so its own restoring of the
  // focus does not win.
  #syncQuestion(props: DialogProps): void {
    const asking = props.asking;
    // The body is hidden while the question shows (display: none drops its scroll position):
    // its position is kept, and set again when the form comes back, before the focus returns
    // (which then does not scroll).
    if (asking && !this.#asking) {
      this.#scrollBeforeQuestion = this.#bodyEl.scrollTop;
    }
    this.#bodyEl.inert = asking;
    if (asking) {
      this.#askIconEl.replaceChildren(parseSvg(props.note?.tone === 'error' ? alertIconSvg : confirmIconSvg));
      this.#askIconEl.dataset.tone = props.note?.tone ?? 'question';
      this.#askTitleEl.textContent = props.askTitle ?? '';
      this.toggleAttribute('data-ask-title', !!props.askTitle);
    }
    // In place of the content (data-asking, see the styles).
    this.toggleAttribute('data-asking', asking);
    if (asking && !this.#asking) {
      this.#focusBeforeQuestion = deepActiveElement();
      requestAnimationFrame(() => this.#defaultButtonElement()?.focus());
    } else if (!asking && this.#asking) {
      const back = this.#focusBeforeQuestion;
      const scrollTop = this.#scrollBeforeQuestion;
      this.#focusBeforeQuestion = null;
      this.#bodyEl.scrollTop = scrollTop;
      requestAnimationFrame(() => {
        this.#bodyEl.scrollTop = scrollTop;
        if (back?.isConnected) {
          back.focus({ preventScroll: true });
        }
      });
    }
    this.#asking = asking;
  }

  // Tells the controller when the form's validity by the browser's constraints changes
  // (see FormDialogConfig.disableInvalidConfirm): after a render (new fields) and on every
  // input. Read from each field's `validity`, not by checkValidity(), which fires `invalid`
  // events that a form library may answer by showing its errors.
  #reportValidity(): void {
    if (!this.#hasForm) {
      return;
    }
    const form = this.getForm();
    const valid = form === null
      || [...form.elements].every((field) => !('validity' in field) || (field as HTMLInputElement).validity.valid);
    if (valid !== this.#reportedValid) {
      this.#reportedValid = valid;
      this.dispatchEvent(
        new CustomEvent('dialog-validity-change', { detail: valid, bubbles: true, composed: true }),
      );
    }
  }

  // The footer's checkbox: hidden without one; the default checkbox shows the
  // controller's state, a custom one is slotted in its place.
  #syncCheck(props: DialogProps): void {
    const check = props.optOut ?? props.createAnother;
    this.#checkBoxEl.hidden = check === null;
    if (check) {
      this.#checkEl.label = check.label;
      this.#checkEl.checked = check.checked;
    }
  }

  // The bar: hidden outside a progress dialog; without a value indeterminate (a stripe that
  // runs, `data-indeterminate`), else filled to it. The width is the run time value, so
  // inline; it moves by a transition. The status line below it, also the bar's spoken value
  // and the tooltip of a line cut off.
  #syncProgress(props: DialogProps): void {
    const progress = props.progress;
    this.#progressPartEl.hidden = progress === null;
    const status = progress?.status ?? '';
    this.#progressStatusEl.textContent = status;
    this.#progressStatusEl.hidden = status === '';
    this.#progressStatusEl.title = status;
    if (status) {
      this.#progressEl.setAttribute('aria-valuetext', status);
    } else {
      this.#progressEl.removeAttribute('aria-valuetext');
    }
    const value = progress?.value ?? null;
    this.#progressEl.toggleAttribute('data-indeterminate', progress !== null && value === null);
    if (value === null) {
      this.#progressEl.removeAttribute('aria-valuenow');
      this.#progressFillEl.style.removeProperty('width');
    } else {
      this.#progressEl.setAttribute('aria-valuenow', String(Math.round(value * 100)));
      this.#progressFillEl.style.width = `${value * 100}%`;
    }
  }

  #syncCloseButton(props: DialogProps): void {
    if (!this.#closeEl) {
      this.#closeEl = this.#headerButton('close-button', 'dialog-close');
      this.#closeEl.append(parseSvg(closeIconSvg));
      this.#headerButtonsEl.append(this.#closeEl);
    }
    this.#closeEl.hidden = !props.closable;
    labelIconButton(this.#closeEl, props.closeLabel);
  }

  // A header button: a subtle icon button of the package, which emits `event` on a click.
  #headerButton(className: string, event: 'dialog-close' | 'dialog-toggle-maximize'): ButtonElement {
    return h<ButtonElement>(buttonTag(), {
      class: className,
      type: 'button',
      variant: 'subtle',
      onclick: () => this.#emit(event),
    });
  }

  // Maximize/Restore, before the close button. It stays the same node across its two states (only its icon and
  // label change), so it keeps the focus when clicked.
  #syncMaximizeButton(props: DialogProps): void {
    if (!props.maximizable) {
      this.#maximizeEl?.remove();
      this.#maximizeEl = null;
      return;
    }
    if (!this.#maximizeEl) {
      this.#maximizeEl = this.#headerButton('close-button maximize-button', 'dialog-toggle-maximize');
      this.#headerButtonsEl.prepend(this.#maximizeEl);
    }
    const button = this.#maximizeEl;
    const state = props.maximized ? 'restore' : 'maximize';
    labelIconButton(button, props.maximizeLabel);
    if (button.dataset.state !== state) {
      button.dataset.state = state;
      button.replaceChildren(parseSvg(props.maximized ? restoreIconSvg : maximizeIconSvg));
    }
  }

  // The footer's buttons are the package's buttons, reconciled, never rebuilt: a button that loses node identity
  // loses focus with it. The loading state is an ordinary prop that arrives on every render.
  #syncActionButtons(props: DialogProps): void {
    // A progress dialog without Cancel has no buttons: no empty row below its bar.
    this.#actionsEl.hidden = props.buttons.length === 0;

    while (this.#buttonEls.length > props.buttons.length) {
      this.#buttonEls.pop()?.remove();
    }
    props.buttons.forEach((button, index) => {
      let el = this.#buttonEls[index];
      if (!el) {
        el = this.#createButton(index);
        this.#buttonEls[index] = el;
        this.#actionsEl.append(el);
      }
      el.toggleAttribute('data-loading', button.loading);
      el.disabled = button.disabled;
      // Only the look of a disabled button: a click still validates (see DialogButtonView.invalid).
      if (button.invalid) {
        el.setAttribute('aria-disabled', 'true');
      } else {
        el.removeAttribute('aria-disabled');
      }
      if (el.variant !== button.variant) {
        el.variant = button.variant;
      }
      const label = el.querySelector('.button-text')!;
      if (label.textContent !== button.text) {
        label.textContent = button.text;
      }
    });
  }

  // The click handler reads the *current* button view rather than closing over one, so
  // the node survives every render — including a swap to the next dialog of a scope.
  #createButton(index: number): ButtonElement {
    return h<ButtonElement>(
      buttonTag(),
      {
        class: 'action-button',
        type: 'button',
        onclick: () => {
          // Not while a question is asked: its note is the question itself, which stays until
          // the dialog is gone or the form is back (else, after Discard, its text would vanish
          // at once while the rest of the dialog fades out).
          if (!this.#asking) {
            this.#dismissNote();
          }
          this.#buttonViews[index]?.onClick();
        },
      },
      h('span', { class: 'spinner' }),
      h('span', { class: 'button-text' }),
    );
  }

  // The note region is the animated box; the note inside it is built here, once, and filled from plain data.
  #syncNoteChrome(props: DialogProps): void {
    if (this.#noteRegionEl.childElementCount === 0) {
      this.#noteTitleEl = h('div', { class: 'note-title' });
      this.#noteTextEl = h('div', { class: 'note-text' });
      this.#noteIconEl = h('span', { class: 'note-icon' });
      this.#noteBoxEl = h(
        'div',
        { class: 'note' },
        h(
          'div',
          { class: 'note-inner' },
          this.#noteIconEl,
          h('div', { class: 'note-body' }, this.#noteTitleEl, this.#noteTextEl),
        ),
      );
      this.#noteTone = null;
      this.#noteRegionEl.replaceChildren(this.#noteBoxEl);
    }

    // Presence for #evaluateNote.
    this.#note = props.note ?? null;

    // Only while there is a note: one that goes keeps its text for the collapse.
    if (props.note && this.#noteTitleEl && this.#noteTextEl) {
      const title = props.note.title ?? '';
      this.#noteTitleEl.textContent = title;
      this.#noteTitleEl.hidden = title === '';
      this.#noteTextEl.textContent = props.note.message;
      // A question (FormAttempt.ask) has its own look and icon; an error the red one.
      if (props.note.tone !== this.#noteTone) {
        this.#noteTone = props.note.tone;
        this.#noteBoxEl!.dataset.tone = props.note.tone;
        this.#noteIconEl!.replaceChildren(
          parseSvg(props.note.tone === 'question' ? confirmIconSvg : noteIconSvg),
        );
      }
    }
  }

  // Opens or closes the details with their height animated (a native <details> changes at
  // once). `data-expanded` follows the click at once (the chevron turns); `open` goes with
  // the opening's start and the closing's end, so the content stays visible while it
  // closes. A click during the animation turns it around from the height it has reached.
  #toggleDetails = (event: Event): void => {
    event.preventDefault();
    const details = this.#detailsEl!;
    const clip = this.#detailsClipEl;
    const expand = !details.hasAttribute('data-expanded');
    const from = details.open ? clip.getBoundingClientRect().height : 0;

    this.#detailsAnim?.cancel();
    this.#detailsAnim = null;
    details.toggleAttribute('data-expanded', expand);
    details.open = true;

    if (reducedMotion()) {
      details.open = expand;
      return;
    }

    const to = expand ? clip.getBoundingClientRect().height : 0;
    const anim = clip.animate(
      [
        { height: `${from}px`, opacity: from === 0 ? 0 : 1, overflow: 'hidden' },
        { height: `${to}px`, opacity: expand ? 1 : 0, overflow: 'hidden' },
      ],
      { duration: DETAILS_TOGGLE_ANIM_MS, easing: 'linear' },
    );
    this.#detailsAnim = anim;
    anim.onfinish = () => {
      this.#detailsAnim = null;
      details.open = expand;
    };
  };

  // The details' copy button. Its text says what it does and, after a copy, that it is done
  // (a live region, so a screen reader hears it).
  #buildCopyButton(): HTMLElement {
    this.#copyIconEl = h('span', { 'aria-hidden': 'true' }, parseSvg(copyIconSvg));
    this.#copyTextEl = h('span', { 'aria-live': 'polite' });
    return h(
      'button',
      { type: 'button', class: 'details-copy', onclick: () => void this.#copyDetails() },
      this.#copyIconEl,
      this.#copyTextEl,
    );
  }

  // Copies the details as the user sees them: their text (line breaks of blocks, <br> and
  // list items included), and for markup also its HTML, so a rich editor keeps a list or a
  // table. Plain text has no HTML: pasted as HTML, its line breaks would collapse.
  async #copyDetails(): Promise<void> {
    const wrapper = slotWrapper(this, 'details') as HTMLElement | null;
    if (!wrapper) {
      return;
    }
    const text = wrapper.innerText;
    try {
      if (isTextOnly(wrapper)) {
        await navigator.clipboard.writeText(text);
      } else {
        await navigator.clipboard.write([
          new ClipboardItem({
            'text/plain': new Blob([text], { type: 'text/plain' }),
            'text/html': new Blob([wrapper.innerHTML], { type: 'text/html' }),
          }),
        ]);
      }
    } catch {
      // Denied by the browser (no permission, not focused): the button stays as it is.
      return;
    }
    this.#showCopied(true);
    this.#copiedTimer = setTimeout(() => this.#showCopied(false), COPIED_SHOW_MS);
  }

  #showCopied(copied: boolean): void {
    if (this.#copiedTimer) {
      clearTimeout(this.#copiedTimer);
      this.#copiedTimer = null;
    }
    this.#copyIconEl.replaceChildren(parseSvg(copied ? checkIconSvg : copyIconSvg));
    this.#copyTextEl.textContent = copied ? this.#copyLabels.copied : this.#copyLabels.copy;
  }

  // Closed at once, without the animation (a new dialog).
  #closeDetails(): void {
    this.#detailsAnim?.cancel();
    this.#detailsAnim = null;
    if (this.#detailsEl) {
      this.#showCopied(false);
      this.#detailsEl.open = false;
      this.#detailsEl.removeAttribute('data-expanded');
    }
  }

  // Take empty slots out of the layout, and mark the text-only ones so a caller's "\n"
  // becomes a line break. Reads the renderer's light DOM, writes only shadow chrome.
  #syncSlotPresence(): void {
    const icon = slotWrapper(this, 'icon');
    this.#iconEl.hidden = !hasContent(icon);

    const title = slotWrapper(this, 'title');
    this.#titleEl.classList.toggle('pre-line', isTextOnly(title));
    const subtitle = slotWrapper(this, 'subtitle');
    this.#subtitleEl.classList.toggle('pre-line', isTextOnly(subtitle));
    this.#headerActionsEl.hidden = !hasContent(slotWrapper(this, 'headerActions'));

    for (const name of SLOT_PARTS) {
      const wrapper = slotWrapper(this, name);
      const part = this.#partEls.get(name)!;
      part.hidden = !hasContent(wrapper);
      part.classList.toggle('pre-line', isTextOnly(wrapper));
    }
  }

  // Going inert blurs whatever was focused; remember it while busy and restore after, so
  // the user isn't stranded with nothing focused (e.g. after a failed submit). The focused
  // field may live in light DOM inside a web component, so pierce shadow roots.
  #syncBusy(props: DialogProps): void {
    const nowBusy = props.buttons.some((button) => button.loading);
    if (!this.#busy && nowBusy) {
      this.#focusBeforeBusy = deepActiveElement();
    } else if (this.#busy && !nowBusy) {
      const toRestore = this.#focusBeforeBusy;
      this.#focusBeforeBusy = null;
      requestAnimationFrame(() => {
        if (toRestore?.isConnected) {
          toRestore.focus();
        }
      });
    }
    this.#busy = nowBusy;
    this.#contentEl!.inert = nowBusy;
    this.#syncButtonsInert(props, nowBusy);
  }

  // The affordance, not the rule: the controller drops a repeat activation from the click
  // itself, because `loading` — and therefore this — only arrives after
  // BUTTON_SPINNER_DELAY_MS. What this adds is that the user can see it.
  //
  // Cancel is exempt, so a slow handler cannot trap the user in the dialog; unless cancel
  // is the busy one itself, in which case there is nothing left to click. (No path
  // currently gets a spinner onto cancel — it settles immediately — but a caller's own
  // action button could, and the rule should not depend on that.)
  #syncButtonsInert(props: DialogProps, nowBusy: boolean): void {
    this.#buttonEls.forEach((el, index) => {
      const button = props.buttons[index];
      el.inert = nowBusy && button != null && (button.role !== 'cancel' || button.loading);
    });
  }

  // ---- Note --------------------------------------------------------------

  // Animate the region's real height (measured, not guessed) between 0 and its natural
  // size, via the Web Animations API rather than a CSS transition: a transition needs
  // concrete start and end values for `height`, and "auto" isn't one. An oversized
  // `max-height` idles most of the time and clips unevenly at the end; an animated grid
  // `fr` track isn't reliably smooth across engines.
  #animateNoteHeight(direction: 'in' | 'out', onFinish?: () => void): void {
    const el = this.#noteRegionEl;
    this.#noteAnim?.cancel();
    if (this.#noteInstant) {
      this.#noteAnim = null;
      onFinish?.();
      return;
    }
    const height = el.getBoundingClientRect().height;
    const keyframes = [
      { height: '0px', opacity: 0 },
      { height: `${height}px`, opacity: 1 },
    ];
    const anim = el.animate(
      direction === 'in' ? keyframes : [...keyframes].reverse(),
      { duration: REJECT_MESSAGE_ANIM_MS, easing: 'ease' },
    );
    this.#noteAnim = anim;
    anim.onfinish = () => {
      if (this.#noteAnim === anim) this.#noteAnim = null;
      onFinish?.();
    };
  }

  // Raise the box when the note gains content, and — for a controller that clears
  // them without the user asking (a new dialog in the scope) — put it away again. The
  // user-driven dismissal is #dismissNote, which animates *before* the content
  // goes, so the collapse still has something to collapse.
  #evaluateNote(): void {
    const raised = this.#note != null;

    if (raised && !this.#noteShown) {
      this.#noteShown = true;
      this.#noteDismissing = false;
      this.#noteRegionEl.classList.remove('collapsed');
      this.#animateNoteHeight('in');
    } else if (!raised && this.#noteShown && !this.#noteDismissing) {
      // A question answered by Escape or the close button (not by a click, which
      // collapses it itself) collapses too: its buttons are going at the same moment.
      if (this.#noteTone === 'question') {
        this.#dismissNote();
      } else {
        this.#resetNote();
      }
    }
  }

  #resetNote(): void {
    this.#noteAnim?.cancel();
    this.#noteAnim = null;
    this.#noteShown = false;
    this.#noteDismissing = false;
    this.#noteRegionEl?.classList.add('collapsed');
  }

  // The user typed, or pressed a button: collapse the message and only then tell the
  // controller, which owns the state and drops it from the next spec. Doing it in that
  // order is what keeps the content on screen for the length of the collapse — by the
  // time the slots are emptied the box is already at zero height.
  #dismissNote = (): void => {
    if (!this.#noteShown || this.#noteDismissing) {
      return;
    }
    this.#noteDismissing = true;
    this.#animateNoteHeight('out', () => {
      this.#noteShown = false;
      this.#noteDismissing = false;
      this.#noteRegionEl.classList.add('collapsed');
      this.#emit('dialog-note-dismiss');
    });
  };

  // ---- Focus & keyboard ------------------------------------------------------------

  /**
   * Send focus back into the form after a validator turned a confirm click down, so the
   * field that has to change is ready to type in rather than a tab away.
   *
   * The first control marked `aria-invalid="true"` wins. That is not a convention this
   * library invents: it is the attribute a screen reader reads to announce a field as
   * invalid, so any form layer that renders accessible errors is already setting it, and
   * the core learns which field failed without the validator having to say. Failing that,
   * `[autofocus]` - the same marker that wins on open - lets a caller point at a field
   * explicitly. With neither, nothing moves and focus stays on the button that was
   * clicked, which is where "press Enter to retry" needs it.
   */
  focusFirstInvalid(): void {
    const form = this.getForm();
    if (!form) {
      return;
    }
    // A validating button may have gone busy, and the end of that restores focus to
    // wherever it was when the click happened (see #syncBusy) - in a later frame than this
    // one, so it would win. Dropping the remembered element leaves it nothing to restore.
    this.#focusBeforeBusy = null;
    // aria-invalid is written by the caller's own re-render, and a framework that batches
    // its updates has not necessarily done that when the verdict comes back: measured with
    // React the attribute lands one frame later. So the DOM is read after a few frames,
    // not straight away.
    //
    // Deliberately not "stop at the first frame that finds something invalid". A field
    // still carrying a mark from the previous attempt would satisfy that immediately, and
    // the answer would be the field that failed *last* time rather than the first one
    // failing now. Waiting for the whole update to land is what makes document order mean
    // what it says.
    let framesLeft = FOCUS_INVALID_FRAMES;
    const look = (): void => {
      if (--framesLeft > 0) {
        requestAnimationFrame(look);
        return;
      }
      const target = form.querySelector<HTMLElement>('[aria-invalid="true"]')
        ?? form.querySelector<HTMLElement>('[autofocus]');
      target?.focus();
    };
    requestAnimationFrame(look);
  }

  /** The focus as on open: after a form was reset for the next record (FormDialogConfig.createAnother). */
  focusStart(): void {
    this.#focusInitial();
  }

  // On open, focus sensibly: an explicit [autofocus] in slotted content wins; else the
  // first form field; else the default button (or, for critical dialogs with no default,
  // the last button — Cancel — so nothing destructive is primed). Content is light DOM,
  // so those queries hit the host; the button lookup uses the stored refs.
  #focusInitial(): void {
    const autofocus = this.querySelector<HTMLElement>('[autofocus]');
    if (autofocus) {
      requestAnimationFrame(() => autofocus.focus());
      return;
    }
    if (this.#hasForm) {
      // First focusable field. `[name]` catches form-associated custom elements
      // (e.g. <wa-input>), whose .focus() delegates to the inner native control.
      const field = this.querySelector<HTMLElement>(
        'input:not([type="hidden"]), select, textarea, [name]',
      );
      if (field) {
        requestAnimationFrame(() => field.focus());
        return;
      }
    }
    const button = this.#defaultButtonElement();
    if (button) {
      requestAnimationFrame(() => {
        // A bug in WebAwesome: its buttons may throw on focus().
        try {
          button.focus();
        } catch {}
      });
    }
  }

  // The button Enter primes, as a DOM node.
  #defaultButtonElement(): HTMLElement | null {
    // Without a default (critical dialogs): Cancel, the safe one; else the last button.
    // Not simply the last: the dialog's own actions may come after Cancel.
    const views = this.#buttonViews;
    const cancel = views.findIndex((button) => button.role === 'cancel');
    const index = this.#defaultButtonIndex ?? (cancel >= 0 ? cancel : views.length - 1);
    return this.#buttonEls[index] ?? null;
  }

  // Plain Enter triggers the default button, but only when focus is in a text field /
  // select. A focused button (native or custom) handles Enter itself; textarea gets a
  // newline. Composed input events from slotted fields still reach the shadow listeners
  // because propagation follows the flattened tree.
  #onKeyDown = (ev: KeyboardEvent): void => {
    // Escape closes by the key itself, not by the native `cancel` event: the browser only
    // lets a dialog refuse a close request once per user activation, so the next Escape
    // (after "Keep editing", say) closed the dialog with no `cancel` event we could
    // prevent. Left alone when something inside already handled the key (an open
    // dropdown, a date picker).
    if (ev.key === 'Escape' && !ev.defaultPrevented && !ev.isComposing) {
      ev.preventDefault();
      this.#emit('dialog-cancel');
      return;
    }
    if (
      ev.key !== 'Enter'
      || ev.defaultPrevented
      || ev.isComposing
      || ev.shiftKey
      || ev.ctrlKey
      || ev.metaKey
      || ev.altKey
    ) {
      return;
    }
    // Enter should trigger the default button when the user is in a form field —
    // including custom form controls (web components) that wrap a native field. We
    // accept a native <input>/<select> (either directly, or revealed at the top of an
    // open-shadow custom control's composed path), or any custom element (tag contains
    // "-") that sits inside the dialog's form. <textarea> (newline) and buttons
    // (self-activating) are intentionally excluded.
    const deepTag = (ev.composedPath()[0] as HTMLElement | null)?.tagName ?? '';
    const retarget = ev.target as HTMLElement | null;
    const inField = deepTag === 'INPUT'
      || deepTag === 'SELECT'
      || (retarget != null
        && retarget.tagName.includes('-')
        && this.getForm()?.contains(retarget) === true);
    if (!inField) {
      return;
    }
    const index = this.#defaultButtonIndex;
    if (index == null) {
      return;
    }
    const button = this.#buttonViews[index];
    if (!button) {
      return;
    }
    ev.preventDefault();
    this.#dismissNote();
    button.onClick();
  };
}

// -------------------------------------------------------------------
// The toasts controller: owns all state, timers, event delegation, the enter/exit
// and FLIP-shuffle animations, dedupe, overflow, and the loading->promise flow. It hands
// the renderer a fully-resolved list of ToastViews to project (see spec.ts).
// -------------------------------------------------------------------

import type {
  ToastAction,
  ToastAppearance,
  ToastContent,
  ToastHandle,
  ToastOptions,
  ToastOverflow,
  ToastPlacement,
  ToastSize,
  ToastSpec,
  ToastsControllerConfig,
  ToastsController as ToastsControllerShape,
  ToastType,
} from '../../api/toasts/toast.js';
import { UiConfigLink } from '../shared/ui-config.js';
import type { ProviderHandle } from '../shared/ui-context.js';
import { assignProvider, overlayTarget, overlayTargetOf } from '../shared/ui-context.js';
import { DISMISS_EVENT, ensureElementRegistered, forgetToastTheme, setToastsPaused, setToastTheme } from './element.js';
import { applyPlacement, splitPlacement } from './placement.js';
import { createToastRenderer } from './renderer.js';
import type { ToastsOfProviders, ToastView, WithToastProvider } from './spec.js';
import { dismissProvider, toastProvider } from './spec.js';
import { injectContainerStyles, TOAST_GAP_PX, themedContainerStyles } from './styles.js';
import type { ToastsTextKey as ToastTextKey } from './texts.js';
import { toastText } from './texts.js';
import { toastThemeOf } from './toast-theme.js';
import { policyEnabled, roleFor } from './view.js';

export { createToastStack, ToastsController };

// Entering and leaving are not mirror images here, because they do not cover the same
// ground. A toast arrives by rising its own height and fading in — a short, calm move that
// works the same whether the toasts are stacked or listed. It leaves by travelling clear
// off the screen, which takes both longer and a direction: swipe-to-dismiss drags a card
// sideways and the exit has to carry on from where the finger let go (see the element's
// onPointerDown), so the way out stays horizontal.
// These are written inline, and an inline transition replaces the stylesheet's outright —
// so they have to name every property that was being transitioned there, or the ones they
// leave out stop animating for that toast from then on. translate/scale carry the stacked
// offset (see the container stylesheet); dropping them is what made settled cards jump
// while a new one slid in.
const ENTER_MS = 400;
// Shared with the FLIP shuffle in animateMovement: when a toast arrives, the ones already
// on screen move aside at the same moment, and any difference in curve or duration reads
// as them setting off at a different time.
const ENTER_EASING = 'ease';
const enterTransition = `transform ${ENTER_MS}ms ${ENTER_EASING}, opacity ${ENTER_MS}ms ${ENTER_EASING},`
  + ` translate ${ENTER_MS}ms ${ENTER_EASING}, scale ${ENTER_MS}ms ${ENTER_EASING}`;
const exitTransition = 'transform 700ms ease-in-out, translate 400ms ease, scale 400ms ease';
const EXIT_MS = 700;
const OFFSCREEN_DISTANCE = '120vw';
const OFFSCREEN_DISTANCE_V = '120vh';

// How much of each card behind the front one stays visible, and how much smaller it gets.
// Past STACK_MAX_DEPTH the cards are fully covered anyway, so they stop receding — letting
// them go on would march the pile across the screen.
const STACK_PEEK_PX = 10;
const STACK_SCALE_STEP = 0.05;
const STACK_MAX_DEPTH = 3;

// Cap-eviction exit: a quick fade in place (see remove()'s "fade" mode).
const fadeTransition = 'opacity 500ms ease';
const FADE_MS = 500;

// Auto-dismiss default for a toast that doesn't specify its own `duration`. Loading
// toasts are the exception — they stay (Infinity) and get this when they settle.
const DEFAULT_DURATION_MS = 5000;

// The `size` option maps to a unitless multiplier the shadow `:host` scales its
// dimensions by. "medium" = 1, so the default leaves the card at its base dimensions.
const notifScales: Record<ToastSize, string> = {
  small: '0.875',
  medium: '1',
  large: '1.125',
};

interface Toast {
  id: number;
  // The provider it belongs to (its theme and texts); none: the one the stack is in.
  provider: ProviderHandle | undefined;
  type: ToastType;
  title: ToastContent | false | undefined;
  icon: ToastContent | false | undefined;
  message: ToastContent;
  duration: number;
  removing: boolean;
  // While removing, which exit is playing. Slide victims must be excluded from
  // the FLIP shuffle (it would clobber their sideways transform); fade victims
  // must be included (opacity doesn't conflict with FLIP, and staying in the
  // shuffle keeps them gliding instead of snapping when the list reflows).
  exitMode: 'slide' | 'fade' | null;
  // Auto-dismiss timer state (supports pause-on-hover / pause-on-hidden).
  timer: number | null; // active setTimeout handle, or null while paused / none
  remaining: number; // ms left to run
  startedAt: number; // timestamp the current run began
  actions: ToastAction[];
  dismissible: boolean;
  // Queue mode: created but held off-screen until a visible slot frees up.
  queued: boolean;
}

// Duck-typed rather than `instanceof Promise`: a thenable from another realm or a promise
// library takes the async path too.
function isPromiseLike(value: unknown): value is PromiseLike<unknown> {
  return (
    typeof value === 'object'
    && value !== null
    && typeof (value as PromiseLike<unknown>).then === 'function'
  );
}

// A toast's duration: its own, else the type's default. Not a positive number: a RangeError.
function durationOf(descriptor: { type: ToastType; duration?: number }): number {
  const duration = descriptor.duration
    ?? (descriptor.type === 'loading' ? Infinity : DEFAULT_DURATION_MS);
  if (!(duration > 0)) {
    throw new RangeError(`A toast's duration must be above 0 (Infinity: it stays), not ${duration}.`);
  }
  return duration;
}

// The key of each type's word: its automatic title, and its name for screen readers.
const typeTextKeys = {
  info: 'toastInfo',
  success: 'toastSuccess',
  warn: 'toastWarn',
  error: 'toastError',
  loading: 'toastLoading',
} as const satisfies Record<ToastType, ToastTextKey>;

// The limits a config may not break: `maxVisible` is at least 1 (Infinity: no limit).
function checkConfig(config: { maxVisible?: number }): void {
  const { maxVisible } = config;
  if (maxVisible !== undefined && !(maxVisible >= 1)) {
    throw new RangeError(`maxVisible must be at least 1 (Infinity: no limit), not ${maxVisible}.`);
  }
}

// The theme and the texts of the toasts of one provider: `id` marks them in the stack (`data-look`), `link` follows
// the provider, `style` has the colors of their action buttons.
type ToastLook = {
  id: string;
  link: UiConfigLink;
  style: HTMLStyleElement;
  unassign: () => void;
};

// The public controller: the methods of the stack, mounted in the provider its host is in.
class ToastsController implements ToastsControllerShape {
  constructor(host?: Element) {
    Object.assign(this, createToastStack({}, () => overlayTargetOf(host)));
  }
}

// The methods, which the constructor gives each controller.
interface ToastsController extends ToastsControllerShape {}

// The controller, and what a framework's `AppRoot` needs of it beyond that (internal). `mountTarget`: where the stack
// is mounted, read with the first toast (it may not exist yet while the stack is made); nothing, the page's provider,
// else the body.
function createToastStack(
  config: ToastsControllerConfig = {},
  mountTarget?: () => ParentNode | null | undefined,
): ToastsControllerShape & ToastsOfProviders {
  // Everything is read through `opts` at the point of use rather than captured here, so `configure()` can
  // replace it and the next toast simply reads what is current. Nothing on screen is
  // disturbed by that; container-level settings are re-applied in applyContainerOptions.
  checkConfig(config);
  let opts: ToastsControllerConfig = config;

  // Icons are on by default (they were always shown before this option existed).
  const autoIcons = (): boolean | ToastType[] => opts.autoIcons ?? true;
  const placement = (): ToastPlacement => opts.placement ?? 'bottom-end';
  const overflow = (): ToastOverflow => opts.overflow ?? 'evict';
  const size = (): ToastSize => opts.size ?? 'medium';
  const autoTitles = (): boolean | ToastType[] | undefined => opts.autoTitles;
  const maxVisible = (): number => opts.maxVisible ?? Infinity;
  const stacked = (): boolean => opts.stacked ?? false;

  // Resolve the appearance for a type: a single value applies to all; a
  // per-type map falls back to "light" for anything unlisted.
  function appearanceFor(type: ToastType): ToastAppearance {
    const option = opts.appearance ?? 'light';
    return typeof option === 'string' ? option : (option[type] ?? 'light');
  }

  const tag = ensureElementRegistered();

  // A look per provider the toasts belong to: the theme and the adapter of that provider, followed by a link of its
  // own (a change re-renders the stack on screen). The toasts that name none have the look of the provider the stack
  // is mounted in (`''`; the default theme and English without one, and before the first toast).
  const looks = new Map<ProviderHandle | undefined, ToastLook>();
  let lookIds = 0;

  function createLook(id: string): ToastLook {
    const look: ToastLook = {
      id,
      link: new UiConfigLink({
        config: () => {
          applyLook(look);
          update();
        },
        texts: () => update(),
      }),
      // The theme's colors of the action buttons (see themedContainerStyles).
      style: document.createElement('style'),
      unassign: () => {},
    };

    return look;
  }

  const stackLook = createLook('');
  looks.set(undefined, stackLook);

  // The look of a provider's toasts, made with its first toast: its <style> is the element that asks the provider.
  function lookOf(provider: ProviderHandle | undefined): ToastLook {
    let look = looks.get(provider);

    if (look === undefined && provider !== undefined) {
      look = createLook(`p${++lookIds}`);
      looks.set(provider, look);
      container.append(look.style);
      look.unassign = assignProvider(look.style, provider);
      look.link.connect(look.style);
      applyLook(look);
    }

    return look ?? stackLook;
  }

  // A provider's look goes with its last toast.
  function dropUnusedLooks(): void {
    for (const [provider, look] of looks) {
      if (provider !== undefined && !toasts.some((toast) => toast.provider === provider)) {
        looks.delete(provider);
        look.link.disconnect();
        look.unassign();
        look.style.remove();
        forgetToastTheme(container, look.id);
      }
    }
  }

  // The adapter's translation of the toast's provider, else English (read at render time, so a change of the language
  // reaches the stack on screen).
  function text(key: ToastTextKey, toast: Toast): string {
    return toastText(lookOf(toast.provider).link.i18n, key);
  }

  const reducedMotionQuery = typeof window !== 'undefined' && window.matchMedia
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : null;

  function prefersReducedMotion(): boolean {
    return reducedMotionQuery?.matches ?? false;
  }

  const container = document.createElement('div');
  container.className = 'toasts-container';
  // The stack's measured layout (see syncStackIndices and applyStackLayout).
  const stackLayouts = new WeakMap<HTMLElement, { scale: number; collapsed: number; expanded: number }>();
  let stackHeights = { collapsed: 0, expanded: 0 };
  container.append(stackLook.style);

  // Persistent aria-live regions: more reliable than announcing via a freshly-inserted
  // role="alert" host. The toasts themselves have role="none".
  let politeRegion: HTMLElement | null = null;
  let assertiveRegion: HTMLElement | null = null;

  function hiddenRegion(live: string, role: string): HTMLElement {
    const el = document.createElement('div');
    el.className = 'toasts-liveregion';
    el.setAttribute('aria-live', live);
    el.setAttribute('role', role);
    return el;
  }

  // Everything that lives on the container rather than on a toast. Split out (and called
  // again by configure), because these settings can change on the live stack: the theme is re-merged over the defaults every time, so a token
  // that is dropped from the theme goes back to its default rather than lingering.
  function applyContainerOptions(): void {
    applyPlacement(container, placement());

    looks.forEach(applyLook);

    // Swipe-dismiss direction (physical, RTL-aware). Only meaningful once the container
    // is in the DOM, since it reads the resolved writing direction; the custom element
    // reads container.dataset.swipe.
    const { horizontal } = splitPlacement(placement());
    if (horizontal === 'center') {
      container.dataset.swipe = 'off';
    } else {
      const rtl = getComputedStyle(container).direction === 'rtl';
      container.dataset.swipe = (horizontal === 'end') !== rtl ? 'right' : 'left';
    }

    // Stacked layout, and which way the cards behind the newest peek out: away from the
    // anchored edge, so the pile always grows into the screen rather than off it.
    if (stacked()) {
      container.dataset.stacked = 'on';
      const { vertical, horizontal } = splitPlacement(placement());
      // applyPlacement just set alignItems inline for a flex column, where it means the
      // INLINE axis. Under grid the same property means the BLOCK axis, so that value
      // would push the cards to the bottom of the box — invisible while the box is one
      // card tall, glaring once expanding makes it tall. Overwritten here rather than in
      // the stylesheet, because an inline declaration is what has to be beaten.
      container.style.alignItems = vertical === 'top' ? 'start' : 'end';
      container.style.justifyItems = horizontal;
      // Shrink toward the anchored edge, not the middle: that edge is where the cards line
      // up, so keeping it fixed is both what the pile should look like and what makes the
      // peek arithmetic in syncStackIndices tractable.
      container.dataset.stackFrom = vertical === 'top' ? 'top' : 'bottom';
    } else {
      delete container.dataset.stacked;
      delete container.dataset.expanded;
      delete container.dataset.stackFrom;
      delete container.dataset.stackMotion;
      // The stack's inline layout (see applyStackLayout) belongs to the stacked state only.
      container.style.removeProperty('height');
      container
        .querySelectorAll<HTMLElement>(':scope > [data-id]')
        .forEach((host) => {
          stackLayouts.delete(host);
          host.style.removeProperty('translate');
          host.style.removeProperty('scale');
        });
      // alignItems belongs to applyPlacement again; justifyItems is meaningless for flex.
      container.style.removeProperty('justify-items');
    }

    if (!politeRegion) {
      politeRegion = hiddenRegion('polite', 'status');
      assertiveRegion = hiddenRegion('assertive', 'alert');
      container.append(politeRegion, assertiveRegion);
    }
  }

  // Merge over the defaults and put the values straight into the stylesheets: the toasts'
  // shadow CSS (setToastTheme) and the action buttons' <style> in the container, for the
  // toasts of this look. No custom properties, so nothing inherits into the slotted content.
  function applyLook(look: ToastLook): void {
    const theme = toastThemeOf(look.link.theme);
    // With the card scale, which the shadow `:host` multiplies its width, padding,
    // font size and gaps by.
    setToastTheme(container, look.id, theme, notifScales[size()]);
    look.style.textContent = themedContainerStyles(theme, look.id);
  }

  applyContainerOptions();

  // The stack goes into the DOM with the first toast, not here: the mount target (the
  // React provider's mount point) may not exist yet while the controller is created. Its
  // styles go into the same root (a shadow root, or the document). The container options
  // are applied again once it is connected (the swipe direction reads the writing mode).
  function mountContainer(): void {
    if (container.isConnected) {
      return;
    }
    // Where the controller says, else in the page's provider (its theme and texts), else in the body.
    const target = mountTarget?.() ?? overlayTarget();
    injectContainerStyles(target);
    target.appendChild(container);
    // Put back after the app took it off the page: asked anew.
    stackLook.link.disconnect();
    stackLook.link.connect(container);
    applyContainerOptions();
  }

  const renderer = createToastRenderer(container, tag);

  const toasts: Toast[] = [];
  let nextId = 0;

  // Close-button clicks and swipes arrive here as a composed, bubbling event;
  // the event target is retargeted to the host element, so we read its data-id.
  container.addEventListener(DISMISS_EVENT, (event) => {
    const host = event.target as HTMLElement | null;
    if (!host) {
      return;
    }
    const id = Number(host.dataset.id);
    if (!Number.isNaN(id)) {
      remove(id);
    }
  });

  // Action-button clicks (light-DOM slotted buttons). Behaviour lives here,
  // keyed by the button's data-action-index — the renderer only renders labels.
  container.addEventListener('click', (event) => {
    const button = (event.target as HTMLElement | null)?.closest<HTMLElement>(
      '[data-action-index]',
    );
    if (!button) {
      return;
    }
    const host = button.closest<HTMLElement>('[data-id]');
    if (!host) {
      return;
    }
    const id = Number(host.dataset.id);
    const index = Number(button.dataset.actionIndex);
    const toast = toasts.find((item) => item.id === id);
    const action = toast?.actions[index];
    if (!action) {
      return;
    }
    const result = action.onClick?.();
    if (isPromiseLike(result)) {
      // A rejection keeps the toast (the action failed, the user may try again) and is
      // rethrown from a fresh task, so it is seen rather than an unhandled rejection.
      Promise.resolve(result).then(
        (keepOpen) => {
          if (keepOpen !== false) {
            remove(id);
          }
        },
        (error: unknown) => {
          queueMicrotask(() => {
            throw error;
          });
        },
      );
    } else if (result !== false) {
      remove(id);
    }
  });

  // Pause auto-dismiss while the pointer is over a toast; resume on
  // leave. Delegated on the container (mouseover/out bubble, unlike
  // enter/leave), so the renderer needn't wire per-host listeners. pause/resume are
  // effectively idempotent, and a stray resume immediately followed by a pause
  // during intra-card movement recomputes ~0 elapsed, so the countdown doesn't
  // drift.
  container.addEventListener('mouseover', (event) => {
    const host = (event.target as HTMLElement | null)?.closest<HTMLElement>(
      '[data-id]',
    );
    if (host) {
      pause(Number(host.dataset.id));
      setExpanded(true);
    }
  });

  container.addEventListener('mouseout', (event) => {
    const host = (event.target as HTMLElement | null)?.closest<HTMLElement>(
      '[data-id]',
    );
    if (host && !host.matches(':focus-within')) {
      resume(Number(host.dataset.id));
    }
  });

  // The same for the keyboard: a toast with the focus does not go away under it (WCAG's
  // "timing adjustable"), and runs on when the focus leaves it (not while the pointer is on it).
  container.addEventListener('focusin', (event) => {
    const host = (event.target as HTMLElement | null)?.closest<HTMLElement>('[data-id]');
    if (host) {
      pause(Number(host.dataset.id));
    }
  });

  container.addEventListener('focusout', (event) => {
    const host = (event.target as HTMLElement | null)?.closest<HTMLElement>('[data-id]');
    const next = event.relatedTarget as Node | null;
    if (host && !(next && host.contains(next)) && !host.matches(':hover')) {
      resume(Number(host.dataset.id));
    }
  });

  // Collapsing is driven from the document, not from the cards' own mouseout, for two
  // reasons that pull in opposite directions. Expanding moves the cards, and one sliding
  // out from under a stationary pointer fires mouseout exactly as leaving does — acting on
  // that made the stack bounce open and shut. But asking only where the pointer was when
  // it left a card misses the other exit: through a gap, or through the part of the
  // container no card covers. From there the container's pointer-events: none means no
  // further event ever arrives, and the stack stays open. Watching the pointer itself
  // answers both — it is the position that matters, not what was left behind.
  //
  // Mouse only. Touch expands by tapping and collapses by tapping elsewhere; a finger
  // wandering off during a swipe-to-dismiss should not fold the stack mid-gesture.
  const onPointerMoveOutside = (event: PointerEvent): void => {
    if (event.pointerType !== 'mouse') {
      return;
    }
    if (pointerOverStack(event)) {
      window.clearTimeout(collapseTimer);
    } else {
      collapseSoon();
    }
  };

  function pointerOverStack(event: MouseEvent): boolean {
    const rect = container.getBoundingClientRect();
    return (
      event.clientX >= rect.left
      && event.clientX <= rect.right
      && event.clientY >= rect.top
      && event.clientY <= rect.bottom
    );
  }

  // --- stacked layout: expanding and collapsing ----------------------------
  //
  // Collapsing is deferred by a beat rather than done on the spot, because the gaps
  // between the cards belong to no toast: moving the pointer from one card to the next
  // leaves the stack for an instant and would otherwise make it snap shut and open again.
  // Sonner bridges those gaps with a generated ::after; that is not available here, since
  // a toast host owns a shadow root and generated content on a shadow host never renders.
  // A cancelled timeout does the same job without touching the layout.
  const COLLAPSE_DELAY_MS = 120;
  let collapseTimer: ReturnType<typeof setTimeout> | undefined;

  function setExpanded(expanded: boolean): void {
    window.clearTimeout(collapseTimer);
    if (!stacked()) {
      return;
    }
    container.dataset.stackMotion = 'toggle';
    if (expanded) {
      container.dataset.expanded = 'on';
      // Only while it is open — an always-on pointermove listener for a stack nobody is
      // looking at would be a needless tax on every mouse move in the page.
      document.addEventListener('pointermove', onPointerMoveOutside);
    } else {
      delete container.dataset.expanded;
      document.removeEventListener('pointermove', onPointerMoveOutside);
    }
    applyStackLayout();
  }

  function collapseSoon(): void {
    window.clearTimeout(collapseTimer);
    collapseTimer = window.setTimeout(
      () => setExpanded(false),
      COLLAPSE_DELAY_MS,
    ) as unknown as ReturnType<typeof setTimeout>;
  }

  // Touch has no hover, so a tap on a card body opens the stack. That gesture is free:
  // the click handler above ignores anything that is not an action button, the close
  // button reports through its own event out of the shadow root, and a swipe never
  // starts on a button and is discarded below its threshold.
  //
  // A second tap deliberately does NOT collapse: by then the finger is usually on its way
  // to an action button, and folding the stack under it would be maddening. Tapping
  // outside is what closes it.
  container.addEventListener('click', (event) => {
    const host = (event.target as HTMLElement | null)?.closest<HTMLElement>(
      '[data-id]',
    );
    if (host) {
      setExpanded(true);
    }
  });

  // Keyboard users reach the cards by tabbing; the stack has to be open for that to be
  // any use. focusout carries the element focus moves *to*, so leaving for something
  // outside the stack collapses it while moving between cards does not.
  container.addEventListener('focusin', () => setExpanded(true));
  container.addEventListener('focusout', (event) => {
    const next = event.relatedTarget as Node | null;
    if (!next || !container.contains(next)) {
      collapseSoon();
    }
  });

  // The composed path, not the target: in a shadow root, the document sees the target
  // retargeted to the shadow host, which the container never contains.
  const onPointerDownOutside = (event: PointerEvent): void => {
    if (!event.composedPath().includes(container)) {
      setExpanded(false);
    }
  };
  document.addEventListener('pointerdown', onPointerDownOutside);

  // Escape dismisses the most recent still-present, dismissible toast. Not an Escape that
  // something else has handled already (a dialog's, an open dropdown's): one key, one effect.
  function onKeyDown(event: KeyboardEvent) {
    if (event.key !== 'Escape' || event.defaultPrevented || event.isComposing) {
      return;
    }

    for (let i = toasts.length - 1; i >= 0; i--) {
      const toast = toasts[i]!;
      if (
        !toast.removing
        && !toast.queued
        && toast.dismissible
      ) {
        remove(toast.id);
        break;
      }
    }
  }
  document.addEventListener('keydown', onKeyDown);

  // Freeze timers + the CSS ring while the tab is backgrounded, so a
  // toast doesn't silently expire off-screen.
  function onVisibilityChange() {
    if (document.hidden) {
      pauseAll();
      setToastsPaused(container, true);
    } else {
      setToastsPaused(container, false);
      resumeAll();
    }
  }
  document.addEventListener('visibilitychange', onVisibilityChange);

  // Where a toast starts: one card-height outside its resting place, on the side the stack
  // is anchored to, so it rises into the corner it belongs to. No writing direction to
  // consult — the move is purely vertical.
  function enterTransform(): string {
    const { vertical } = splitPlacement(placement());
    return `translateY(${vertical === 'top' ? '-' : ''}100%)`;
  }

  // Where a toast goes: clear of the viewport, toward the nearest edge, which for a corner
  // placement is the horizontal one a swipe would have thrown it at.
  function exitTransform(): string {
    const { vertical, horizontal } = splitPlacement(placement());
    if (horizontal === 'center') {
      return `translateY(${vertical === 'top' ? '-' : ''}${OFFSCREEN_DISTANCE_V})`;
    }
    const rtl = getComputedStyle(container).direction === 'rtl';
    const toRight = (horizontal === 'end') !== rtl;
    return `translateX(${toRight ? '' : '-'}${OFFSCREEN_DISTANCE})`;
  }

  function startTimer(toast: Toast) {
    if (toast.duration === Infinity || toast.remaining <= 0) {
      return;
    }

    toast.startedAt = Date.now();
    toast.timer = window.setTimeout(() => {
      toast.timer = null;
      remove(toast.id);
    }, toast.remaining);
  }

  function pause(id: number) {
    const toast = toasts.find((item) => item.id === id);

    if (!toast || toast.timer === null) {
      return;
    }

    window.clearTimeout(toast.timer);
    toast.timer = null;
    toast.remaining = Math.max(
      0,
      toast.remaining - (Date.now() - toast.startedAt),
    );
  }

  function resume(id: number) {
    const toast = toasts.find((item) => item.id === id);

    if (
      !toast
      || toast.removing
      || toast.queued
      || toast.timer !== null
      || toast.duration === Infinity
    ) {
      return;
    }

    startTimer(toast);
  }

  function pauseAll() {
    for (const toast of toasts) {
      pause(toast.id);
    }
  }

  function resumeAll() {
    // Won't override a hover pause: with a hidden tab there's no pointer, and
    // resume() is a no-op for anything already running.
    for (const toast of toasts) {
      resume(toast.id);
    }
  }

  function getPositions() {
    const positions = new Map<number, DOMRect>();

    container.querySelectorAll<HTMLElement>('[data-id]').forEach((element) => {
      positions.set(
        Number(element.dataset.id),
        element.getBoundingClientRect(),
      );
    });

    return positions;
  }

  function animateMovement(previous: Map<number, DOMRect>) {
    if (prefersReducedMotion()) {
      return;
    }

    // A stack never moves anything by layout — collapsed or expanded, every card sits in
    // the same grid cell and only its transform differs. So the only difference a rect can
    // show is that transform, which getBoundingClientRect includes: FLIP would animate a
    // movement the stylesheet is already animating, at its own duration, on top of it.
    if (stacked()) {
      return;
    }

    requestAnimationFrame(() => {
      container
        .querySelectorAll<HTMLElement>('[data-id]')
        .forEach((element) => {
          const id = Number(element.dataset.id);

          // Skip toasts that are sliding out: they're gliding off-screen
          // via their own transform, which a FLIP translateY here would stomp
          // on. Fade-exiting ones are deliberately NOT skipped — opacity doesn't
          // conflict with the shuffle, and keeping them in it makes them glide
          // to their new slot instead of snapping (the "jump" while fading).
          const toast = toasts.find((item) => item.id === id);
          if (toast?.removing && toast.exitMode === 'slide') {
            return;
          }

          const oldPosition = previous.get(id);

          if (!oldPosition) {
            return;
          }

          const newPosition = element.getBoundingClientRect();
          const deltaY = oldPosition.top - newPosition.top;

          if (deltaY !== 0) {
            element.animate(
              [
                { transform: `translateY(${deltaY}px)` },
                { transform: 'translateY(0)' },
              ],
              // Same duration and curve as the arriving toast's own slide. The two happen
              // at once and are read as one movement, so a different easing here — the
              // former ease-in-out, which also brakes at the start — made the settled
              // toasts look like they set off late.
              {
                duration: ENTER_MS,
                easing: ENTER_EASING,
              },
            );
          }
        });
    });
  }

  // Resolve a toast into the fully-computed view model the renderer
  // renders. All policy (title fallback, severity prefix, icon mode) lives here
  // so the renderer stay dumb.
  function toView(toast: Toast): ToastView {
    // A visible default heading (the severity word) is shown only when the
    // caller omitted the title AND the controller policy opts this type in.
    const defaultTitleShown = toast.title === undefined
      && policyEnabled(autoTitles(), toast.type);

    // Resolve the heading: `false` -> none; omitted -> policy default or none;
    // otherwise the caller's value.
    let title: ToastContent | null;
    if (toast.title === false) {
      title = null;
    } else if (toast.title === undefined) {
      title = defaultTitleShown
        ? text(typeTextKeys[toast.type], toast)
        : null;
    } else {
      title = toast.title;
    }

    // The hidden severity prefix is redundant only when a visible default
    // heading already states the severity. Punctuation is composed here so
    // the renderer renders the same string.
    const severityLabel = defaultTitleShown ? null : `${text(typeTextKeys[toast.type], toast)}: `;

    // Resolve the icon into one of three modes:
    // - "custom": caller supplied one -> slot it (light DOM).
    // - "default": omitted + policy opts in (or loading) -> shadow built-in.
    // - "none": `false`, or omitted with the policy off.
    const customIcon = toast.icon !== undefined && toast.icon !== false
      ? toast.icon
      : null;
    let iconMode: ToastView['iconMode'];
    if (customIcon !== null) {
      iconMode = 'custom';
    } else if (
      toast.type === 'loading'
      || (toast.icon === undefined
        && policyEnabled(autoIcons(), toast.type))
    ) {
      // The spinner IS the loading affordance, so it ignores the icon policy.
      iconMode = toast.icon === false ? 'none' : 'default';
    } else {
      iconMode = 'none';
    }

    return {
      id: toast.id,
      look: lookOf(toast.provider).id,
      provider: toast.provider,
      type: toast.type,
      duration: toast.duration,
      dismissLabel: text('toastDismiss', toast),
      iconMode,
      icon: customIcon,
      severityLabel,
      title,
      message: toast.message,
      actions: toast.actions.map((action) => ({ label: action.label })),
      dismissible: toast.dismissible,
      appearance: appearanceFor(toast.type),
    };
  }

  function update(previous?: Map<number, DOMRect>) {
    // Queued toasts exist in state but aren't rendered yet.
    renderer.render(toasts.filter((item) => !item.queued).map(toView));
    syncStackIndices();

    if (previous) {
      animateMovement(previous);
    }
  }

  // Both stacked states are transforms off a single shared grid cell: the collapsed one
  // from a card's depth in the pile, the expanded one from the real heights of the cards
  // in front of it. Laying the expanded state out for real (a flex column) and only the
  // collapsed one by transform would put a layout change between the two — and layout
  // changes do not animate, so expanding would snap open. Measuring costs a reflow here,
  // which playEnter is about to force anyway.
  //
  // The newest host is the last child, so both the depth and the running offset count back
  // from the end.
  function syncStackIndices(): void {
    if (!stacked()) {
      return;
    }
    // A toast is arriving or leaving, so the re-stack travels alongside its slide.
    container.dataset.stackMotion = 'shuffle';

    const hosts = Array.from(
      container.querySelectorAll<HTMLElement>(':scope > [data-id]'),
    );
    const newest = hosts.length - 1;
    const frontHeight = hosts[newest]?.offsetHeight ?? 0;
    let offset = 0;

    for (let position = newest; position >= 0; position--) {
      const host = hosts[position]!;
      const depth = Math.min(newest - position, STACK_MAX_DEPTH);
      const scale = 1 - depth * STACK_SCALE_STEP;

      // The collapsed offset is derived, not a fixed step per depth: what should be
      // constant is how far a card's trailing edge clears the front card's — 14px, no
      // matter how tall the card itself is. A fixed step assumes every toast is the same
      // height, and a short one in front (a loading toast, say) then lets the taller card
      // behind it show far more than a sliver. Height times scale is the visual extent,
      // since transform-origin sits on the anchored edge.
      const peek = frontHeight + depth * STACK_PEEK_PX - host.offsetHeight * scale;

      stackLayouts.set(host, { scale, collapsed: Math.max(0, peek), expanded: offset });
      offset += host.offsetHeight + TOAST_GAP_PX;
    }

    // The container carries its own height, because its children all share one cell and it
    // would otherwise stay one card tall — the expanded pile would then hang outside the
    // area the pointer has to stay in to keep it open.
    const collapsed = hosts[newest]?.offsetHeight ?? 0;
    stackHeights = { collapsed, expanded: Math.max(collapsed, offset - TOAST_GAP_PX) };
    applyStackLayout();
  }

  // The measured layout of the stack (syncStackIndices), put on the hosts and the container
  // as the real properties, for the current state (collapsed or expanded): the stylesheet
  // transitions them. Inline translate and scale compose with the transform the enter, exit
  // and swipe write, so neither has to know about the other.
  function applyStackLayout(): void {
    if (!stacked()) {
      return;
    }
    const expanded = container.dataset.expanded === 'on';
    // Away from the anchored edge, so the pile always grows into the screen.
    const dir = splitPlacement(placement()).vertical === 'top' ? 1 : -1;
    container
      .querySelectorAll<HTMLElement>(':scope > [data-id]')
      .forEach((host) => {
        const layout = stackLayouts.get(host);
        if (layout) {
          host.style.translate = `0 ${(expanded ? layout.expanded : layout.collapsed) * dir}px`;
          host.style.scale = expanded ? '1' : String(layout.scale);
        }
      });
    container.style.height = `${expanded ? stackHeights.expanded : stackHeights.collapsed}px`;
  }

  // Compose the announcement from what's actually on screen (works for any
  // content type, since we read the rendered light-DOM text).
  function announce(toast: Toast) {
    const host = container.querySelector<HTMLElement>(
      `[data-id="${toast.id}"]`,
    );
    const titleText = host?.querySelector('[slot="title"]')?.textContent?.trim() ?? '';
    const messageText = host?.querySelector('[slot="content"]')?.textContent?.trim() ?? '';
    const message = [text(typeTextKeys[toast.type], toast), titleText, messageText]
      .filter(Boolean)
      .join(' ');

    const region = roleFor(toast.type) === 'alert' ? assertiveRegion : politeRegion;
    if (!region) {
      return;
    }
    // Clear then set on the next frame so repeated identical text still fires.
    region.textContent = '';
    requestAnimationFrame(() => {
      region.textContent = message;
    });
  }

  // Play the enter slide for a freshly-rendered host.
  function playEnter(toast: Toast) {
    const element = container.querySelector<HTMLElement>(
      `[data-id="${toast.id}"]`,
    );

    if (element && !prefersReducedMotion()) {
      element.style.transform = enterTransform();
      element.style.opacity = '0';

      // Force the browser to commit the start position before the transition is
      // enabled. Without this reflow the two style writes collapse into a single
      // computed change and the toast pops in instead of sliding.
      void element.offsetWidth;

      element.style.transition = enterTransition;
      element.style.transform = '';
      element.style.opacity = '';

      // Hand the toast back to the stylesheet once it has arrived. Its inline transition
      // is fixed at the entrance timing, while the stylesheet's follows
      // data-stack-motion and switches between the shuffle and the quicker hover expand —
      // which it cannot do as long as an inline declaration outranks it.
      window.setTimeout(() => {
        element.style.transition = '';
      }, ENTER_MS);
    }
  }

  // `mode` picks the exit animation:
  // - "slide" (default): timer/click/swipe dismissals glide off-screen.
  // - "fade": cap-evictions dissolve quickly in place. A fade is layout-neutral
  //   (opacity only), so simultaneous evictions can't clobber one another the
  //   way concurrent sideways slides would, and by the time the slot collapses
  //   the element is already invisible — no blink, no jump.
  function remove(id: number, mode: 'slide' | 'fade' = 'slide') {
    const toast = toasts.find((item) => item.id === id);

    if (!toast || toast.removing) {
      return;
    }

    // A queued toast isn't on screen: just drop it, no animation.
    if (toast.queued) {
      const index = toasts.findIndex((item) => item.id === id);
      if (index !== -1) {
        toasts.splice(index, 1);
      }
      dropUnusedLooks();
      return;
    }

    toast.removing = true;
    toast.exitMode = mode;

    if (toast.timer !== null) {
      window.clearTimeout(toast.timer);
      toast.timer = null;
    }

    const drop = () => {
      const index = toasts.findIndex((item) => item.id === id);

      if (index === -1) {
        return;
      }

      const previous = getPositions();

      toasts.splice(index, 1);
      update(previous);
      dropUnusedLooks();
      promoteQueued();
    };

    const element = container.querySelector<HTMLElement>(`[data-id="${id}"]`);

    // No node to animate, or the user prefers reduced motion: drop immediately.
    if (!element || prefersReducedMotion()) {
      drop();
      return;
    }

    if (mode === 'fade') {
      element.style.transition = fadeTransition;

      requestAnimationFrame(() => {
        element.style.opacity = '0';
      });

      window.setTimeout(drop, FADE_MS);
      return;
    }

    // The at-rest translateX(0) has already been painted in previous frames, so
    // enabling the transition and then flipping the transform in the next frame
    // animates cleanly.
    element.style.transition = exitTransition;

    requestAnimationFrame(() => {
      element.style.transform = exitTransform();
    });

    window.setTimeout(drop, EXIT_MS);
  }

  function visibleCount(): number {
    return toasts.filter((item) => !item.removing && !item.queued)
      .length;
  }

  // Evict mode: trim the oldest visible toasts past the cap (fade exit).
  function enforceCap() {
    const cap = maxVisible();
    if (cap === Infinity) {
      return;
    }

    const active = toasts.filter(
      (item) => !item.removing && !item.queued,
    );
    const excess = active.length - cap;

    // Oldest first (array order == insertion order). Cap-evictions fade rather
    // than slide — a displaced toast quietly yields its space.
    for (let i = 0; i < excess; i++) {
      remove(active[i]!.id, 'fade');
    }
  }

  // Queue mode: when a slot frees up, promote the oldest waiting toast.
  // Promotes at most one queued toast, and says whether it did. One is the right unit for
  // the usual caller — a toast left, so a slot opened — while configure(), which can free
  // several slots at once by raising the cap, loops until this comes back false.
  function promoteQueued(): boolean {
    const cap = maxVisible();
    if (overflow() !== 'queue' || cap === Infinity) {
      return false;
    }
    if (visibleCount() >= cap) {
      return false;
    }
    const next = toasts.find((item) => item.queued);
    if (!next) {
      return false;
    }

    const previous = getPositions();
    next.queued = false;
    update(previous);
    playEnter(next);
    startTimer(next);
    announce(next);
    return true;
  }

  function normalizeSpec(spec: ToastSpec): ToastOptions {
    // String shorthand: the renderer's content type includes plain strings.
    return typeof spec === 'string' ? { message: spec } : spec;
  }

  function handleFor(id: number): ToastHandle {
    return {
      dismiss: () => remove(id),
      set: (descriptor) => setDescriptor(id, descriptor),
    };
  }

  // Full replace, never a patch: any field a descriptor omits goes back to its default
  // (dismissible -> true, duration -> the type's normal default) rather than keeping
  // whatever the toast had before. That is what lets show() and set() share one shape
  // and semantics, and it is also what makes settling out of `loading` safe by default —
  // a loading toast opened non-dismissible doesn't stay stuck that way unless the
  // settling descriptor says so again.
  function setDescriptor(
    id: number,
    descriptor: { type: ToastType } & ToastOptions,
  ): void {
    const toast = toasts.find((item) => item.id === id);
    if (!toast || toast.removing) {
      return;
    }

    toast.type = descriptor.type;
    toast.title = descriptor.title;
    toast.icon = descriptor.icon;
    toast.message = descriptor.message as ToastContent;
    toast.actions = descriptor.actions ?? [];
    toast.dismissible = descriptor.dismissible ?? true;

    const duration = durationOf(descriptor);
    toast.duration = duration;
    toast.remaining = duration;
    if (toast.timer !== null) {
      window.clearTimeout(toast.timer);
      toast.timer = null;
    }
    if (!toast.queued) {
      startTimer(toast);
    }

    if (!toast.queued) {
      update();
      announce(toast);
    }
  }

  function show(
    descriptor: { type: ToastType } & ToastOptions & WithToastProvider,
  ): ToastHandle {
    mountContainer();
    const previous = getPositions();
    const duration = durationOf(descriptor);

    const toast: Toast = {
      id: nextId++,
      provider: descriptor[toastProvider],
      type: descriptor.type,
      title: descriptor.title,
      icon: descriptor.icon,
      message: descriptor.message as ToastContent,
      duration,
      removing: false,
      exitMode: null,
      timer: null,
      remaining: duration,
      startedAt: 0,
      actions: descriptor.actions ?? [],
      dismissible: descriptor.dismissible ?? true,
      queued: false,
    };

    toasts.push(toast);

    // Queue mode: hold this one off-screen if we're already at the cap.
    if (overflow() === 'queue' && visibleCount() > maxVisible()) {
      toast.queued = true;
      return handleFor(toast.id);
    }

    update(previous);
    playEnter(toast);
    startTimer(toast);
    announce(toast);

    // Evict mode handles the cap here; queue mode already gated above.
    if (overflow() === 'evict') {
      enforceCap();
    }

    return handleFor(toast.id);
  }

  function sugar(type: ToastType, spec: ToastSpec): ToastHandle {
    return show({ type, ...normalizeSpec(spec) });
  }

  return {
    info(spec) {
      return sugar('info', spec);
    },
    success(spec) {
      return sugar('success', spec);
    },
    warn(spec) {
      return sugar('warn', spec);
    },
    error(spec) {
      return sugar('error', spec);
    },
    loading(spec) {
      return sugar('loading', spec);
    },
    promise<T>(
      promise: Promise<T>,
      messages: {
        loading: ToastSpec;
        success: ToastSpec | ((value: T) => ToastSpec);
        error: ToastSpec | ((error: unknown) => ToastSpec);
      },
    ): Promise<T> {
      const handle = sugar('loading', messages.loading);

      // The settled phases accept either content or a function of the settled value.
      void promise.then(
        (value) => {
          const spec = typeof messages.success === 'function'
            ? messages.success(value)
            : messages.success;
          handle.set({ type: 'success', ...normalizeSpec(spec) });
        },
        (error) => {
          const spec = typeof messages.error === 'function'
            ? messages.error(error)
            : messages.error;
          handle.set({ type: 'error', ...normalizeSpec(spec) });
        },
      );

      return promise;
    },
    configure(next: ToastsControllerConfig) {
      checkConfig(next);
      // A wholesale replacement, not a merge: a field left out goes back to its default,
      // so the object handed in is always the complete truth about this controller. That
      // is what lets a caller — or a React provider pushing its current config — hand it
      // over without having to work out what changed.
      opts = next;
      applyContainerOptions();
      // The per-toast settings (icons, titles, appearance, texts) are read at render
      // time, so re-rendering is all it takes for the stack already on screen to pick
      // them up. A tightened `maxVisible` is enforced the way it is on arrival.
      enforceCap();
      while (promoteQueued()) {
        // Raising the cap can free several slots at once.
      }
      update();
    },

    [dismissProvider](provider: ProviderHandle) {
      for (const toast of toasts.filter((item) => item.provider === provider)) {
        remove(toast.id);
      }
    },

    dismissAll() {
      // The waiting ones first, so a slot freed by a leaving toast promotes none of them.
      for (const toast of toasts.filter((item) => item.queued)) {
        remove(toast.id);
      }
      for (const toast of [...toasts]) {
        remove(toast.id);
      }
    },
    destroy() {
      for (const toast of toasts) {
        if (toast.timer !== null) {
          window.clearTimeout(toast.timer);
          toast.timer = null;
        }
      }
      toasts.length = 0;

      window.clearTimeout(collapseTimer);
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      document.removeEventListener('pointerdown', onPointerDownOutside);
      document.removeEventListener('pointermove', onPointerMoveOutside);

      looks.forEach((look) => look.link.disconnect());
      renderer.destroy();
      container.remove();
    },
  };
}

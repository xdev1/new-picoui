import type * as api from '../../api/elements/dialog/dialog-element.js';
import type { DialogClosedBy, DialogSurface, DialogWidth } from '../../index.js';
import { ButtonElement } from '../button/button-element.js';
import { component, createHost } from '../shared/component.js';
import { elementOf, isFilled, slotOf } from '../shared/elements.js';
import { isSubmitButton } from '../shared/implicit-submit.js';
import { closePopoverIn } from '../shared/open-popovers.js';
import { createRegistry } from '../shared/registry.js';
import { createLocalizer } from '../shared/texts.js';
import { TooltipElement } from '../tooltip/tooltip-element.js';
import {
  type DialogEntrance,
  type DialogOwner,
  type DialogParts,
  dialogEnter,
  dialogOwner,
  dialogParts,
} from './dialog-channel.js';
import { closeIconSvg, maximizeIconSvg, restoreIconSvg } from './icons.js';
import { lockBackgroundScroll, unlockBackgroundScroll } from './scroll-lock.js';
import { CLOSE_ANIMATION_FALLBACK_MS, DIALOG_GROW_ANIM_MS, dialogStyles } from './styles.js';

export { DialogElement };

const buttonTag = createRegistry('dialog-button', () => class extends ButtonElement {});
const tooltipTag = createRegistry('dialog-tooltip', () => class extends TooltipElement {});

const dialogSurfaces = ['dialog', 'drawer'] as const satisfies readonly DialogSurface[];

const dialogWidths = ['default', 'medium', 'wide', 'extraWide', 'full'] as const satisfies readonly DialogWidth[];

const closedByValues = ['any', 'closerequest', 'none'] as const satisfies readonly DialogClosedBy[];

// What takes the focus first in the body: a control, also one of a custom element that hands its focus on.
const FOCUSABLE = 'input:not([type="hidden"]), select, textarea, button, a[href], [tabindex]:not([tabindex="-1"]), '
  + '[contenteditable=""], [contenteditable="true"]';

/**
 * A modal dialog: a header (the `heading`, the `subheading`, the slots `icon` and `actions`, the close and the
 * Maximize button), the content (the default slot, which scrolls) and a footer (the slot `footer`). The app opens and
 * closes it by `open`; Escape, the close button and (with `closedBy` `any`) a click on the backdrop fire the cancelable
 * `cancel`, and close it unless it is canceled. `toggle` after each opening and closing.
 *
 * The app registers it under a tag of its choice; its theme and texts come from the nearest `AppRootElement`:
 * ```html
 * <app-dialog open heading="Rename">
 *   <form><app-text-field name="name" label="Name"></app-text-field></form>
 *   <app-button slot="footer" variant="primary">Save</app-button>
 * </app-dialog>
 * ```
 */
class DialogElement extends component({
  props: {
    open: {
      type: Boolean,
      default: false,
      attr: { reflected: true },
    },
    heading: {
      type: String,
      default: '',
      attr: { reflected: true },
    },
    subheading: {
      type: String,
      default: '',
      attr: { reflected: true },
    },
    surface: {
      type: String,
      default: 'dialog' as DialogSurface,
      check: (value) => dialogSurfaces.includes(value),
      attr: { reflected: true },
    },
    width: {
      type: String,
      default: 'default' as DialogWidth,
      check: (value) => dialogWidths.includes(value),
      attr: { reflected: true },
    },
    maximizable: {
      type: Boolean,
      default: false,
      attr: { reflected: true },
    },
    maximized: {
      type: Boolean,
      default: false,
      attr: { reflected: true },
    },
    closedBy: {
      type: String,
      default: 'closerequest' as DialogClosedBy,
      check: (value) => closedByValues.includes(value),
      attr: { name: 'closedby', reflected: true },
    },
  },
  styles: dialogStyles,
  events: {
    cancel: {
      type: Event,
    },
    toggle: {
      type: Event,
    },
  },
}) implements api.DialogElement {
  readonly #host = createHost(this);

  /** The element this dialog is built into, which takes over its entrance and its first focus (internal). */
  [dialogOwner]: DialogOwner | null = null;

  readonly #surface = document.createElement('dialog');

  readonly #content: HTMLDivElement;

  readonly #header: HTMLDivElement;

  readonly #icon: HTMLSpanElement;

  readonly #heading: HTMLSpanElement;

  readonly #headingText = document.createTextNode('');

  readonly #subheading: HTMLSpanElement;

  readonly #subheadingText = document.createTextNode('');

  readonly #actions: HTMLDivElement;

  readonly #maximize: ButtonElement;

  readonly #close: ButtonElement;

  readonly #body: HTMLDivElement;

  readonly #footer: HTMLDivElement;

  readonly #slots = {
    icon: slotOf('icon'),
    heading: slotOf('heading'),
    subheading: slotOf('subheading'),
    actions: slotOf('actions'),
    body: slotOf(),
    footer: slotOf('footer'),
  };

  // Whether the native dialog is open and not closing, and the scroll of the page locked meanwhile.
  #shown = false;

  // Counts the closings: one that is overtaken (opened again while its animation runs) leaves the dialog open.
  #closings = 0;

  constructor() {
    super();

    this.#slots.heading.append(this.#headingText);
    this.#slots.subheading.append(this.#subheadingText);

    this.#icon = elementOf('span', 'icon', this.#slots.icon);
    this.#heading = elementOf('span', 'heading', this.#slots.heading);
    this.#heading.id = 'heading';
    this.#heading.setAttribute('part', 'heading');
    this.#subheading = elementOf('span', 'subheading', this.#slots.subheading);
    this.#subheading.setAttribute('part', 'subheading');
    this.#actions = elementOf('div', 'header-actions', this.#slots.actions);

    this.#maximize = this.#headerButton('maximize', () => this.#toggleMaximized());
    this.#close = this.#headerButton('close', () => this.#requestClose());
    this.#close.innerHTML = closeIconSvg;

    this.#header = elementOf(
      'div',
      'header',
      this.#icon,
      elementOf('div', 'titles', this.#heading, this.#subheading),
      this.#actions,
      elementOf('div', 'header-buttons', tooltipAround(this.#maximize), tooltipAround(this.#close)),
    );
    this.#header.setAttribute('part', 'header');

    this.#body = elementOf('div', 'body', this.#slots.body);
    this.#body.id = 'body';
    this.#body.setAttribute('part', 'body');

    this.#footer = elementOf('div', 'footer', this.#slots.footer);
    this.#footer.setAttribute('part', 'footer');

    this.#content = elementOf('div', 'dialog-content', this.#header, this.#body, this.#footer);

    this.#surface.setAttribute('part', 'dialog');
    this.#surface.tabIndex = -1;
    this.#surface.setAttribute('aria-describedby', 'body');
    this.#surface.append(this.#content);

    // The host made the shadow root for the stylesheet.
    this.shadowRoot!.append(this.#surface);

    // A part shows only with content.
    this.shadowRoot!.addEventListener('slotchange', () => this.#host.requestUpdate());

    // Escape closes by the key itself, not by the native `cancel` event: the browser lets a dialog refuse a close
    // request only once per user activation, so the next Escape (after "Keep editing", say) would close it with no
    // `cancel` to prevent. Left alone when something inside handled the key already (an open list); an open popover
    // inside (a date field's calendar) is closed first, not the dialog.
    this.#surface.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && !event.defaultPrevented && !event.isComposing) {
        event.preventDefault();

        if (!closePopoverIn(this.#surface)) {
          this.#requestClose();
        }
      }
    });

    // Another close request of the browser's (a phone's back gesture): the dialog decides, as for Escape.
    this.#surface.addEventListener('cancel', (event) => {
      event.preventDefault();
      this.#requestClose();
    });

    // A click on the backdrop is a click on the dialog outside its box.
    this.#surface.addEventListener('click', (event) => {
      if (event.target === this.#surface && this.closedBy === 'any' && !this.#isInside(event)) {
        this.#requestClose();
      }
    });

    this.#footer.addEventListener('click', (event) => this.#submitFromFooter(event));

    this.#host.addController({
      hostConnected: () => this.#host.requestUpdate(),
      hostDisconnected: () => this.#closeNow(),
      hostUpdate: () => this.#sync(),
    });
  }

  /** The parts the owner animates (internal). */
  get [dialogParts](): DialogParts {
    return { surface: this.#surface, content: this.#content, body: this.#body };
  }

  /** Plays the entrance again and moves the focus as on opening: the owner's next content (internal). */
  [dialogEnter](): void {
    if (this.#shown) {
      this.#enter();
      this.#focusInitial();
    }
  }

  #headerButton(part: string, onClick: () => void): ButtonElement {
    const button = document.createElement(buttonTag()) as ButtonElement;

    button.className = 'header-button';
    button.setAttribute('part', part);
    button.type = 'button';
    button.variant = 'subtle';
    button.addEventListener('click', onClick);

    return button;
  }

  #sync(): void {
    const text = createLocalizer(this.#host.i18n);
    const maximized = this.maximizable && this.maximized;

    this.#headingText.data = this.heading;
    this.#subheadingText.data = this.subheading;

    this.#heading.hidden = this.heading === '' && !hasAssigned(this.#slots.heading);
    this.#subheading.hidden = this.subheading === '' && !hasAssigned(this.#slots.subheading);
    this.#icon.hidden = !isFilled(this.#slots.icon);
    this.#actions.hidden = !isFilled(this.#slots.actions);
    this.#footer.hidden = !isFilled(this.#slots.footer);

    this.#close.hidden = this.closedBy === 'none';
    labelIconButton(this.#close, text('dialogLabelClose', null));

    this.#maximize.hidden = !this.maximizable;
    labelIconButton(this.#maximize, text(maximized ? 'dialogLabelRestore' : 'dialogLabelMaximize', null));

    const state = maximized ? 'restore' : 'maximize';

    if (this.#maximize.dataset.state !== state) {
      this.#maximize.dataset.state = state;
      this.#maximize.innerHTML = maximized ? restoreIconSvg : maximizeIconSvg;
    }

    this.#header.hidden = [this.#heading, this.#subheading, this.#icon, this.#actions, this.#close, this.#maximize]
      .every((part) => part.hidden);

    if (this.#heading.hidden) {
      this.#surface.removeAttribute('aria-labelledby');
    } else {
      this.#surface.setAttribute('aria-labelledby', 'heading');
    }

    if (this.open) {
      this.#show();
    } else {
      void this.#hide();
    }
  }

  #show(): void {
    if (!this.isConnected || this.#shown) {
      return;
    }

    this.#shown = true;

    // Opened again while its closing runs: it stays.
    if (this.#surface.open) {
      this.#closings++;
      this.#surface.classList.remove('closing');

      return;
    }

    this.#surface.showModal();
    lockBackgroundScroll();
    this.#enter();
    this.#focusInitial();
    this.dispatchEvent(new Event('toggle'));
  }

  // Plays the closing, then closes the modal. The element stays where it is: the app's (or a framework's) node.
  async #hide(): Promise<void> {
    if (!this.#shown) {
      return;
    }

    this.#shown = false;

    const closing = ++this.#closings;
    const surface = this.#surface;

    surface.classList.add('closing');

    await Promise.race([
      new Promise<void>((resolve) => {
        const ended = (event: Event) => {
          if (event.target === surface) {
            surface.removeEventListener('animationend', ended);
            resolve();
          }
        };

        surface.addEventListener('animationend', ended);
      }),
      new Promise<void>((resolve) => setTimeout(resolve, CLOSE_ANIMATION_FALLBACK_MS)),
    ]);

    if (closing !== this.#closings) {
      return;
    }

    surface.classList.remove('closing');
    surface.close();
    unlockBackgroundScroll();
    this.dispatchEvent(new Event('toggle'));
  }

  // Taken out of the page: closed at once, without the animation. Put back while `open`, it shows again.
  #closeNow(): void {
    this.#closings++;
    this.#surface.classList.remove('closing');

    if (this.#surface.open) {
      this.#surface.close();
      unlockBackgroundScroll();
    }

    this.#shown = false;
  }

  // The entrance: the box grows in from nothing, a drawer slides in from its edge; a fade only with reduced motion.
  #enter(): void {
    const entrance = this[dialogOwner]?.entrance() ?? this.#entrance();

    this.#surface.animate(entrance.keyframes, { duration: entrance.duration, easing: 'cubic-bezier(0.2, 0, 0, 1)' });
  }

  #entrance(): DialogEntrance {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return { keyframes: [{ opacity: 0 }, { opacity: 1 }], duration: DIALOG_GROW_ANIM_MS };
    }

    if (this.surface === 'drawer') {
      // Transforms have no logical equivalent: the edge by the writing direction.
      const offscreen = getComputedStyle(this).direction === 'rtl' ? '-100%' : '100%';

      return {
        keyframes: [{ transform: `translateX(${offscreen})` }, { transform: 'translateX(0)' }],
        duration: DIALOG_GROW_ANIM_MS,
      };
    }

    return {
      keyframes: [{ transform: 'scale(0)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }],
      duration: DIALOG_GROW_ANIM_MS,
    };
  }

  // In the next frame, so a framework has rendered the content: the owner's choice, else an element with `autofocus`
  // (the body's, then the footer's), else the body's first control, else the surface itself.
  #focusInitial(): void {
    requestAnimationFrame(() => {
      if (!this.#shown) {
        return;
      }

      const target = this[dialogOwner]?.initialFocus() ?? this.#firstFocus();

      // A control of another library may throw on focus().
      try {
        target.focus();
      } catch {}
    });
  }

  #firstFocus(): HTMLElement {
    const body = [...elementsIn([this.#slots.body])];
    const footer = [...elementsIn([this.#slots.footer])];

    const autofocus = [...body, ...footer].find((element) =>
      element.hasAttribute('autofocus') && isFocusable(element, true)
    );

    return (autofocus ?? body.find((element) => isFocusable(element, false)) ?? this.#surface) as HTMLElement;
  }

  #requestClose(): void {
    if (this.closedBy === 'none' || !this.open) {
      return;
    }

    if (this.dispatchEvent(new Event('cancel', { cancelable: true }))) {
      this.open = false;
    }
  }

  #toggleMaximized(): void {
    this.maximized = !this.maximized;
    this[dialogOwner]?.maximizedChanged(this.maximized);
  }

  #isInside(event: MouseEvent): boolean {
    const box = this.#surface.getBoundingClientRect();

    return event.clientX >= box.left && event.clientX <= box.right && event.clientY >= box.top
      && event.clientY <= box.bottom;
  }

  // A submit button in the footer without a form of its own submits the body's first form (`requestSubmit()`, so its
  // fields are validated): a slot takes only the host's children, so a footer's button cannot be in the body's form.
  // After the click's whole dispatch, so a listener on the way can cancel it, like a button's activation.
  #submitFromFooter(event: Event): void {
    const path = event.composedPath();
    const button = path.slice(0, path.indexOf(this.#footer)).find(submitsWithoutForm);

    if (button !== undefined) {
      setTimeout(() => {
        if (!event.defaultPrevented) {
          this.#bodyForm()?.requestSubmit();
        }
      });
    }
  }

  #bodyForm(): HTMLFormElement | null {
    for (const element of this.#slots.body.assignedElements({ flatten: true })) {
      const form = element instanceof HTMLFormElement ? element : element.querySelector('form');

      if (form !== null) {
        return form;
      }
    }

    return null;
  }
}

// A header button in this package's tooltip, which has no box: the button stays the item of its row.
function tooltipAround(button: HTMLElement): TooltipElement {
  const tooltip = document.createElement(tooltipTag()) as TooltipElement;

  tooltip.append(button);

  return tooltip;
}

// A header button is an icon only: its name for assistive tech, and the text of the tooltip around it.
function labelIconButton(button: HTMLElement, label: string): void {
  if (button.getAttribute('aria-label') !== label) {
    button.setAttribute('aria-label', label);
    (button.parentElement as TooltipElement).text = label;
  }
}

// Whether the app put content into a slot (not its fallback, which `isFilled` counts).
function hasAssigned(slot: HTMLSlotElement): boolean {
  return slot.assignedNodes().some((node) =>
    node.nodeType === Node.ELEMENT_NODE || (node.textContent ?? '').trim() !== ''
  );
}

// The elements of a slot's content in their order, through the slots that pass content on (an element inside another's
// shadow root), not into shadow roots.
function* elementsIn(roots: Iterable<Element>): Generator<Element> {
  for (const root of roots) {
    if (root instanceof HTMLSlotElement) {
      yield* elementsIn(root.assignedElements({ flatten: true }));
    } else {
      yield root;
      yield* elementsIn(root.children);
    }
  }
}

function isFocusable(element: Element, any: boolean): boolean {
  if (!(element instanceof HTMLElement) || element.inert || element.hidden || isDisabled(element)) {
    return false;
  }

  if (element.checkVisibility?.() === false) {
    return false;
  }

  return any || element.shadowRoot?.delegatesFocus === true || element.matches(FOCUSABLE);
}

function isDisabled(element: HTMLElement): boolean {
  return 'disabled' in element && element.disabled === true;
}

// A submit button, native or this package's, that belongs to no form: a click on it submits nothing by itself.
function submitsWithoutForm(target: EventTarget): boolean {
  if (target instanceof HTMLButtonElement) {
    return target.type === 'submit' && target.form === null;
  }

  const button = target as Partial<Record<typeof isSubmitButton, boolean>> & { form?: HTMLFormElement | null };

  return button[isSubmitButton] === true && button.form == null;
}

import type { UiTheme } from '../../api/theme.js';
import type { StatusViewKind, StatusViewLayout, UiTextKey } from '../../index.js';
import { ButtonElement } from '../button/button-element.js';
import { checkedValue, enumAttribute } from '../shared/attributes.js';
import { elementOf, isFilled, slotOf } from '../shared/elements.js';
import { createRegistry } from '../shared/registry.js';
import { SCREEN_CSS } from '../shared/screen-styles.js';
import { themedStyleSheet } from '../shared/stylesheet.js';
import { createLocalizer } from '../shared/texts.js';
import { UiConfigLink } from '../shared/ui-config.js';
import { askUiConfig } from '../shared/ui-context.js';
import { constant } from '../shared/utils.js';

export { StatusViewElement };

const LAYOUTS = constant(['inline', 'screen'] as const satisfies readonly StatusViewLayout[]);

const KINDS = constant(
  [
    'default',
    'empty',
    'no-results',
    'not-found',
    'forbidden',
    'expired',
    'maintenance',
    'error',
  ] as const satisfies readonly StatusViewKind[],
);

type Preset = Exclude<StatusViewKind, 'default'>;

// The icon of each preset: its paths on a 24×24 grid (Tabler's, MIT: `inbox`, `search`, `file-unknown`, `lock`,
// `clock`, `tool`, `alert-triangle`).
const KIND_ICONS = constant(
  {
    empty: [
      'M4 6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z',
      'M4 13h3l3 3h4l3-3h3',
    ],
    'no-results': ['M3 10a7 7 0 1 0 14 0a7 7 0 1 0-14 0', 'M21 21l-6-6'],
    'not-found': [
      'M14 3v4a1 1 0 0 0 1 1h4',
      'M17 21H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h7l5 5v11a2 2 0 0 1-2 2z',
      'M12 17v.01',
      'M12 14a1.5 1.5 0 1 0-1.14-2.474',
    ],
    forbidden: [
      'M5 13a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-6z',
      'M11 16a1 1 0 1 0 2 0a1 1 0 0 0-2 0',
      'M8 11V7a4 4 0 1 1 8 0v4',
    ],
    expired: ['M3 12a9 9 0 1 0 18 0a9 9 0 0 0-18 0', 'M12 7v5l3 3'],
    maintenance: ['M7 10h3V7L6.5 3.5a6 6 0 0 1 8 8l6 6a2 2 0 0 1-3 3l-6-6a6 6 0 0 1-8-8L7 10'],
    error: [
      'M12 9v4',
      'M12 16h.01',
      'M10.363 3.591l-8.106 13.534a1.914 1.914 0 0 0 1.636 2.871h16.214a1.914 1.914 0 0 0 1.636-2.87L13.637 3.59a1.914 1.914 0 0 0-3.274 0z',
    ],
  } as const satisfies Record<Preset, readonly string[]>,
);

// The default heading and message of each preset.
const KIND_TEXTS = constant(
  {
    empty: ['statusViewEmpty', 'statusViewEmptyMessage'],
    'no-results': ['statusViewNoResults', 'statusViewNoResultsMessage'],
    'not-found': ['statusViewNotFound', 'statusViewNotFoundMessage'],
    forbidden: ['statusViewForbidden', 'statusViewForbiddenMessage'],
    expired: ['statusViewExpired', 'statusViewExpiredMessage'],
    maintenance: ['statusViewMaintenance', 'statusViewMaintenanceMessage'],
    error: ['statusViewError', 'statusViewErrorMessage'],
  } as const satisfies Record<Preset, readonly [UiTextKey, UiTextKey]>,
);

// The status (the icon on a light ground of the accent, an error's in the danger color; the heading and the message,
// centered), inline (no background of its own) or on a screen (`SCREEN_CSS`: a card, the brand, the footer, the hint).
const STATUS_VIEW_CSS = /* css */ `
  :host {
    display: block;
    color: var(--param-text-color);
    font-size: var(--param-font-size);
    line-height: 1.5;
  }

  :host([hidden]) {
    display: none;
  }

  :host([layout='screen']) {
    height: 100%;
  }

  .inline,
  .inline > .column,
  .inline .card {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.75rem;
  }

  .inline {
    padding: 2rem 1rem;
    text-align: center;
  }

  .inline .footer {
    width: min(25rem, 100%);
  }

  .status {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.5rem;
    text-align: center;
  }

  .screen .status {
    padding-block: 0.5rem;
  }

  .status-icon {
    display: grid;
    place-items: center;
    width: 3.5rem;
    height: 3.5rem;
    margin-bottom: 0.5rem;
    border-radius: 50%;
    background: color-mix(in srgb, var(--param-accent-color) 12%, transparent);
    color: var(--param-accent-color);
  }

  .status-icon[hidden],
  .heading:empty,
  .message:empty,
  .action[hidden] {
    display: none;
  }

  .status-icon svg {
    width: 1.75rem;
    height: 1.75rem;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.75;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  [data-kind='error'] > .status-icon {
    background: color-mix(in srgb, var(--param-danger-color) 12%, transparent);
    color: var(--param-danger-color);
  }

  .inline .status-icon {
    width: 3rem;
    height: 3rem;
    margin-bottom: 0.25rem;
  }

  .inline .status-icon svg,
  ::slotted([slot='icon']) {
    width: 1.5rem;
    height: 1.5rem;
  }

  .heading {
    margin: 0;
    font-size: calc(var(--param-large-font-size) * 1.2);
    font-weight: 700;
    line-height: 1.25;
  }

  .inline .heading {
    font-size: var(--param-large-font-size);
    font-weight: 600;
    line-height: 1.5;
  }

  .message {
    max-width: 25rem;
    margin: 0;
    color: var(--param-muted-text-color);
  }

  /* On a screen the button is as wide as the card. */
  .screen .action {
    display: block;
  }

  .screen .action::part(button) {
    width: 100%;
    justify-content: center;
    min-height: 2.25rem;
  }
${SCREEN_CSS}`;

function statusViewStyleSheet(theme: UiTheme): CSSStyleSheet {
  return themedStyleSheet(STATUS_VIEW_CSS, theme);
}

const buttonTag = createRegistry('status-view-button', () => class extends ButtonElement {});

const SVG = 'http://www.w3.org/2000/svg';

function iconOf(kind: Preset): SVGSVGElement {
  const svg = document.createElementNS(SVG, 'svg');

  svg.setAttribute('viewBox', '0 0 24 24');

  for (const d of KIND_ICONS[kind]) {
    const path = document.createElementNS(SVG, 'path');

    path.setAttribute('d', d);
    svg.append(path);
  }

  return svg;
}

/**
 * Why there is nothing (else) to show: an empty list, no results, a page that does not exist, no access, an expired
 * session, maintenance, an error; inline in a page, or as a screen of its own. Every part is shown only when given:
 * the brand (with `headline`), the icon (the kind's or the slot's), the heading and the message (the kind's or the
 * app's), the app's extras, the button, the footer, the hint.
 *
 * The app registers it under a tag of its choice:
 * ```html
 * <app-status-view kind="no-results" action-label="Clear filters"></app-status-view>
 * ```
 *
 * @slot - The app's extras, below the message (e.g. an error id).
 * @slot icon - In place of the kind's icon (an SVG in `currentColor`, drawn in the accent).
 * @slot logo - With the brand (only with `headline`).
 * @slot footer - Below a line, centered.
 * @slot hint - A small note at the end; below the card on a screen.
 * @event action - Its button was clicked (bubbling).
 * @customElement
 */
class StatusViewElement extends HTMLElement {
  static readonly observedAttributes = [
    'layout',
    'kind',
    'headline',
    'subheadline',
    'heading',
    'message',
    'action-label',
  ];

  readonly #link: UiConfigLink;

  readonly #root = elementOf('div', 'inline');

  readonly #brand = elementOf('div', 'brand');

  readonly #logo = elementOf('span', 'logo');

  readonly #title = elementOf('p', 'title');

  readonly #subtitle = elementOf('p', 'subtitle');

  readonly #status = elementOf('div', 'status');

  readonly #icon = elementOf('span', 'status-icon');

  readonly #iconSlot = slotOf('icon');

  readonly #heading = elementOf('p', 'heading');

  readonly #message = elementOf('p', 'message');

  readonly #action: ButtonElement;

  readonly #footer = elementOf('div', 'footer');

  readonly #footerSlot = slotOf('footer');

  readonly #logoSlot = slotOf('logo');

  constructor() {
    super();

    this.#link = new UiConfigLink({
      config: () => {
        this.shadowRoot!.adoptedStyleSheets = [statusViewStyleSheet(this.#link.theme)];
        this.#render();
      },
      texts: () => this.#render(),
    });

    const root = this.attachShadow({ mode: 'open' });

    root.adoptedStyleSheets = [statusViewStyleSheet(this.#link.theme)];
    this.#action = document.createElement(buttonTag()) as ButtonElement;
    this.#action.className = 'action';
    this.#action.type = 'button';
    this.#action.variant = 'primary';
    this.#action.setAttribute('part', 'action');
    this.#action.addEventListener('click', () => this.dispatchEvent(new Event('action', { bubbles: true })));
    this.#icon.setAttribute('aria-hidden', 'true');
    this.#icon.append(this.#iconSlot);
    this.#logo.setAttribute('aria-hidden', 'true');
    this.#logo.append(this.#logoSlot);
    this.#brand.append(this.#logo, elementOf('div', '', this.#title, this.#subtitle));
    this.#status.append(this.#icon, this.#heading, this.#message, slotOf());
    this.#footer.append(this.#footerSlot);
    this.#root.append(
      elementOf(
        'div',
        'column',
        elementOf('div', 'card', this.#brand, this.#status, this.#action, this.#footer),
        slotOf('hint'),
      ),
    );
    root.append(this.#root);

    for (const each of [this.#iconSlot, this.#footerSlot, this.#logoSlot]) {
      each.addEventListener('slotchange', () => this.#render());
    }

    this.#render();
  }

  /**
   * `inline` (the default): inside a page, without a background of its own; `screen`: a card on a screen of its own,
   * filling its container (the app gives the height: `100dvh` for the whole window). The attribute `layout`,
   * reflected; an invalid attribute is `inline`, an invalid property throws a `RangeError`.
   */
  get layout(): StatusViewLayout {
    return enumAttribute(this.getAttribute('layout'), LAYOUTS, 'inline');
  }

  set layout(value: StatusViewLayout) {
    this.setAttribute('layout', checkedValue(value, LAYOUTS, 'layout'));
  }

  /**
   * A preset: its icon, its heading and its message; `default` (the default): none, only what the app gives. The
   * attribute `kind`; an invalid attribute is `default`, an invalid property throws a `RangeError`.
   */
  get kind(): StatusViewKind {
    return enumAttribute(this.getAttribute('kind'), KINDS, 'default');
  }

  set kind(value: StatusViewKind) {
    this.setAttribute('kind', checkedValue(value, KINDS, 'kind'));
  }

  /** The brand: the app's name above the status, with `subheadline` and the slot `logo`; `''` (the default): none. */
  get headline(): string {
    return this.getAttribute('headline') ?? '';
  }

  set headline(value: string) {
    this.setAttribute('headline', value);
  }

  /** The line below the app's name (only with `headline`). */
  get subheadline(): string {
    return this.getAttribute('subheadline') ?? '';
  }

  set subheadline(value: string) {
    this.setAttribute('subheadline', value);
  }

  /** In place of the kind's heading; `''` (the default): the kind's. */
  get heading(): string {
    return this.getAttribute('heading') ?? '';
  }

  set heading(value: string) {
    this.setAttribute('heading', value);
  }

  /** In place of the kind's message; `''` (the default): the kind's. */
  get message(): string {
    return this.getAttribute('message') ?? '';
  }

  set message(value: string) {
    this.setAttribute('message', value);
  }

  /** The button below the message (the attribute `action-label`, e.g. "Back to start"); `''` (the default): none. */
  get actionLabel(): string {
    return this.getAttribute('action-label') ?? '';
  }

  set actionLabel(value: string) {
    this.setAttribute('action-label', value);
  }

  connectedCallback(): void {
    this.#link.connect(this);
  }

  disconnectedCallback(): void {
    this.#link.disconnect();
  }

  attributeChangedCallback(): void {
    this.#render();
  }

  /** Internal: React's provider asks again (see `askUiConfig`). */
  [askUiConfig](): void {
    this.#link.ask();
  }

  #render(): void {
    const text = createLocalizer(this.#link.i18n);
    const kind = this.kind;
    const screen = this.layout === 'screen';
    const texts = kind === 'default' ? undefined : KIND_TEXTS[kind];
    const heading = this.heading !== '' ? this.heading : texts === undefined ? '' : text(texts[0], null);

    this.#root.className = screen ? 'screen' : 'inline';
    this.#brand.hidden = this.headline === '';
    this.#title.textContent = this.headline;
    this.#subtitle.textContent = this.subheadline;
    this.#logo.hidden = !isFilled(this.#logoSlot);
    this.#status.dataset['kind'] = kind;

    // The kind's icon is the slot's fallback: the app's own replaces it.
    if (this.#iconSlot.dataset['kind'] !== kind) {
      this.#iconSlot.dataset['kind'] = kind;
      this.#iconSlot.replaceChildren(...(kind === 'default' ? [] : [iconOf(kind)]));
    }

    this.#icon.hidden = kind === 'default' && !isFilled(this.#iconSlot);
    this.#heading.textContent = heading;

    // A heading for assistive tech only where it leads a screen.
    if (screen && heading !== '') {
      this.#heading.setAttribute('role', 'heading');
      this.#heading.setAttribute('aria-level', '2');
    } else {
      this.#heading.removeAttribute('role');
      this.#heading.removeAttribute('aria-level');
    }

    this.#message.textContent = this.message !== '' ? this.message : texts === undefined ? '' : text(texts[1], null);
    this.#action.hidden = this.actionLabel === '';
    this.#action.textContent = this.actionLabel;
    this.#footer.hidden = !isFilled(this.#footerSlot);
  }
}

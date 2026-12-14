import type { UiTheme } from '../../api/theme.js';
import { elementOf, slotOf } from '../shared/elements.js';
import { themedStyleSheet } from '../shared/stylesheet.js';
import { UiConfigLink } from '../shared/ui-config.js';

export { PageHeaderElement };

// One line: the title with its badges, the subtitle below it, the actions at the end; in a narrow header the actions
// wrap below the title. Not selectable, like the toolbars.
const PAGE_HEADER_CSS = /* css */ `
  :host {
    display: block;
  }

  :host([hidden]),
  [hidden] {
    display: none;
  }

  .header {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-start;
    justify-content: space-between;
    gap: 0.5rem 1rem;
    color: var(--param-text-color);
    font-size: var(--param-font-size);
    -webkit-user-select: none;
    user-select: none;
  }

  .main {
    flex: 1 1 auto;
    min-width: 0;
  }

  .title-line {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.25rem 0.75rem;
    min-height: 2rem;
  }

  .heading {
    min-width: 0;
    margin: 0;
    font-size: calc(var(--param-large-font-size) * 1.25);
    font-weight: 600;
    letter-spacing: -0.01em;
    line-height: 1.3;
    overflow-wrap: anywhere;
  }

  .badges,
  .actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.5rem;
  }

  .actions {
    flex: none;
    min-height: 2rem;
  }

  .subheading {
    margin: 0.125rem 0 0;
    color: var(--param-muted-text-color);
  }
`;

function pageHeaderStyleSheet(theme: UiTheme): CSSStyleSheet {
  return themedStyleSheet(PAGE_HEADER_CSS, theme);
}

/**
 * The header of a page: its title (`heading`) with its badges after it (the slot `badges`, e.g. a status), its
 * subtitle below (`subheading`), and its actions at the end of the line (the slot `actions`, e.g. the buttons that
 * change a status). Each part only when given.
 *
 * The app registers it under a tag of its choice:
 * ```html
 * <app-page-header heading="Supervisory Board" subheading="Acme AG">
 *   <app-button slot="actions">Edit</app-button>
 * </app-page-header>
 * ```
 *
 * @slot badges - After the title.
 * @slot actions - At the end of the line.
 * @csspart header - The whole header.
 * @csspart heading - The title.
 * @csspart subheading - The subtitle.
 * @customElement
 */
class PageHeaderElement extends HTMLElement {
  static readonly observedAttributes = ['heading', 'subheading'];

  readonly #link: UiConfigLink;

  readonly #heading: HTMLHeadingElement;

  readonly #subheading: HTMLParagraphElement;

  constructor() {
    super();

    this.#link = new UiConfigLink({ config: () => this.#applyTheme(), texts: () => {} });

    const root = this.attachShadow({ mode: 'open' });

    root.adoptedStyleSheets = [pageHeaderStyleSheet(this.#link.theme)];
    this.#heading = elementOf('h2', 'heading');
    this.#heading.setAttribute('part', 'heading');
    this.#subheading = elementOf('p', 'subheading');
    this.#subheading.setAttribute('part', 'subheading');

    const badges = slotOf('badges');
    const actions = slotOf('actions');

    badges.className = 'badges';
    actions.className = 'actions';

    const header = elementOf(
      'header',
      'header',
      elementOf('div', 'main', elementOf('div', 'title-line', this.#heading, badges), this.#subheading),
      actions,
    );

    header.setAttribute('part', 'header');
    root.append(header);
    this.#render();
  }

  /** The page's title; `''` (the default): none. */
  get heading(): string {
    return this.getAttribute('heading') ?? '';
  }

  set heading(value: string) {
    this.setAttribute('heading', value);
  }

  /** Below the title, muted; `''` (the default): none. */
  get subheading(): string {
    return this.getAttribute('subheading') ?? '';
  }

  set subheading(value: string) {
    this.setAttribute('subheading', value);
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

  #render(): void {
    const heading = this.heading;
    const subheading = this.subheading;

    this.#heading.textContent = heading;
    this.#heading.hidden = heading === '';
    this.#subheading.textContent = subheading;
    this.#subheading.hidden = subheading === '';
  }

  #applyTheme(): void {
    this.shadowRoot!.adoptedStyleSheets = [pageHeaderStyleSheet(this.#link.theme)];
  }
}

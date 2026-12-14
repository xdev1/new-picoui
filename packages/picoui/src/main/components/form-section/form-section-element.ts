import type { UiTheme } from '../../api/theme.js';
import { formSection } from '../shared/form-layout-channel.js';
import { themedStyleSheet } from '../shared/stylesheet.js';
import { UiConfigLink } from '../shared/ui-config.js';
import { askUiConfig } from '../shared/ui-context.js';

export { FormSectionElement };

// Without a box of its own (`display: contents`): its header and its fields are items of the form layout's grid (or of
// any form's flow), so the fields line up with the layout's others. The header spans both columns.
const FORM_SECTION_CSS = /* css */ `
  :host {
    display: contents;
  }

  :host([hidden]) {
    display: none;
  }

  .header {
    grid-column: 1 / -1;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
    min-height: 1.75rem;
    margin-top: 0.5rem;
    padding-bottom: 0.25rem;
    border-bottom: 1px solid var(--param-divider-color);
    color: var(--param-text-color);
  }

  .heading {
    font-size: var(--param-large-font-size);
    font-weight: 600;
  }

  .actions {
    display: flex;
    gap: 0.5rem;
  }
`;

function formSectionStyleSheet(theme: UiTheme): CSSStyleSheet {
  return themedStyleSheet(FORM_SECTION_CSS, theme);
}

/**
 * A section of a form: a heading (`heading`) with the section's actions at its end (the slot `actions`, e.g. a
 * button), above its fields (the default slot). It has no box, so in a form layout its fields line up with the
 * layout's others. A group for assistive tech, named by its heading. It does not disable its fields: a native
 * `<fieldset disabled>` around it does (also every other control in it).
 *
 * The app registers it under a tag of its choice:
 * ```html
 * <app-form-section heading="Address"><app-text-field label="City"></app-text-field></app-form-section>
 * ```
 */
class FormSectionElement extends HTMLElement {
  static readonly observedAttributes = ['heading'];

  readonly #internals: ElementInternals;

  readonly #link: UiConfigLink;

  readonly #header: HTMLDivElement;

  readonly #heading: HTMLSpanElement;

  constructor() {
    super();

    this.#internals = this.attachInternals();
    this.#internals.role = 'group';
    this.#link = new UiConfigLink({ config: () => this.#applyTheme(), texts: () => {} });

    const root = this.attachShadow({ mode: 'open' });

    root.adoptedStyleSheets = [formSectionStyleSheet(this.#link.theme)];
    this.#header = document.createElement('div');
    this.#header.className = 'header';
    this.#header.setAttribute('part', 'header');
    this.#heading = document.createElement('span');
    this.#heading.className = 'heading';
    this.#heading.setAttribute('part', 'heading');

    const actions = document.createElement('slot');

    actions.name = 'actions';
    actions.className = 'actions';
    actions.addEventListener('slotchange', () => this.#render());
    this.#header.append(this.#heading, actions);
    root.append(this.#header, document.createElement('slot'));
    this.#render();
  }

  /** The section's heading, also its name for assistive tech; `''` (the default): no header (unless it has actions). */
  get heading(): string {
    return this.getAttribute('heading') ?? '';
  }

  set heading(value: string) {
    this.setAttribute('heading', value);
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

  /** Internal: the mark of a section, which passes the form layout on to its fields. */
  readonly [formSection] = true;

  #render(): void {
    const heading = this.heading;

    this.#heading.textContent = heading;
    this.#internals.ariaLabel = heading === '' ? null : heading;
    this.#header.hidden = heading === '' && !this.querySelector(':scope > [slot="actions"]');
  }

  #applyTheme(): void {
    this.shadowRoot!.adoptedStyleSheets = [formSectionStyleSheet(this.#link.theme)];
  }
}

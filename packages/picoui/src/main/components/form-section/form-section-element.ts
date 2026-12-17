import { component, createHost } from '../shared/component.js';
import { formSection } from '../shared/form-layout-channel.js';
import { themedStyles } from '../shared/stylesheet.js';

export { FormSectionElement };

// Without a box of its own (`display: contents`): its header and its fields are items of the form layout's grid (or of
// any form's flow), so the fields line up with the layout's others. The header spans both columns.
const formSectionCss = /* css */ `
  :host {
    display: contents;
    font-size: var(--param-large-font-size);
  }

  :host([hidden]) {
    display: none;
  }

  .header {
    grid-column: 1 / -1;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.5em;
    min-height: 1.75em;
    margin-top: 0.5em;
    padding-bottom: 0.25em;
    border-bottom: 1px solid var(--param-divider-color);
    color: var(--param-text-color);
  }

  .heading {
    font-size: var(--param-large-font-size);
    font-weight: 600;
  }

  .actions {
    display: flex;
    gap: 0.5em;
  }
`;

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
class FormSectionElement extends component({
  description:
    'A section of a form: a heading with its actions, above its fields. No box: in a form layout its fields line up with the layout\'s others.',
  props: {
    heading: {
      type: String,
      default: '',
      attr: { reflected: true },
      description: 'The heading, also its name for assistive tech; `\'\'`: no header (unless it has actions).',
    },
  },
  styles: themedStyles(formSectionCss),
  slots: {
    '': 'The section\'s fields.',
    'actions': 'Its actions, at the end of the header (e.g. a small subtle button).',
  },
  parts: {
    header: 'The header: the heading and the actions, a line below.',
    heading: 'The heading.',
  },
}) {
  readonly #host = createHost(this);

  readonly #internals: ElementInternals;

  readonly #header: HTMLDivElement;

  readonly #heading: HTMLSpanElement;

  constructor() {
    super();

    this.#internals = this.attachInternals();
    this.#internals.role = 'group';
    this.#header = document.createElement('div');
    this.#header.className = 'header';
    this.#header.setAttribute('part', 'header');
    this.#heading = document.createElement('span');
    this.#heading.className = 'heading';
    this.#heading.setAttribute('part', 'heading');

    const actions = document.createElement('slot');

    actions.name = 'actions';
    actions.className = 'actions';
    actions.addEventListener('slotchange', () => this.#host.requestUpdate());
    this.#header.append(this.#heading, actions);
    // The host made the shadow root for the stylesheet.
    this.shadowRoot!.append(this.#header, document.createElement('slot'));
    this.#host.addController({ hostUpdate: () => this.#render() });
  }

  /** Internal: the mark of a section, which passes the form layout on to its fields. */
  readonly [formSection] = true;

  #render(): void {
    const heading = this.heading;

    this.#heading.textContent = heading;
    this.#internals.ariaLabel = heading === '' ? null : heading;
    this.#header.hidden = heading === '' && !this.querySelector(':scope > [slot="actions"]');
  }
}

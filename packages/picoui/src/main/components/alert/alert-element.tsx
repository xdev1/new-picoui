/** @jsxRuntime classic */
/** @jsx h */
/** @jsxFrag Fragment */
import type * as api from '../../api/elements/alert-element.js';
import type { AlertTone } from '../../index.js';
import { ButtonElement } from '../button/button-element.js';
import { svgUrl } from '../nav-tree/styles.js';
import { component, createHost } from '../shared/component.js';
import { createRegistry } from '../shared/registry.js';
import { themedStyles } from '../shared/stylesheet.js';
import { createLocalizer } from '../shared/texts.js';
import { constant } from '../shared/utils.js';
import type { VElement } from '../shared/vdom/types.js';
import { h } from '../shared/vdom/vdom.js';

export { AlertElement };

const buttonTag = createRegistry('alert-button', () => class extends ButtonElement {});

const alertTones = constant(['info', 'success', 'warning', 'danger'] as const satisfies readonly AlertTone[]);

// Tabler's `info-circle`, `circle-check`, `alert-triangle`, `alert-circle` and `x` (MIT), as CSS images.
const closeIcon = svgUrl(`<path d='M18 6 6 18M6 6l12 12'/>`, '1.75');

const circle = 'M3 12a9 9 0 1 0 18 0a9 9 0 0 0-18 0';

const toneIcons = constant(
  {
    info: svgUrl(`<path d='${circle}M12 9h.01M11 12h1v4h1'/>`, '1.75'),
    success: svgUrl(`<path d='${circle}M9 12l2 2l4-4'/>`, '1.75'),
    warning: svgUrl(
      `<path d='M12 9v4M10.363 3.591l-8.106 13.534a1.914 1.914 0 0 0 1.636 2.871h16.214a1.914 1.914 0 0 0 `
        + `1.636-2.871l-8.106-13.534a1.914 1.914 0 0 0-3.274 0zM12 16h.01'/>`,
      '1.75',
    ),
    danger: svgUrl(`<path d='${circle}M12 8v4M12 16h.01'/>`, '1.75'),
  } as const satisfies Record<AlertTone, string>,
);

// The box has its tone's color as its text color: the frame, the ground (a light mix with the surface) and the icon
// take it from there, the texts have the theme's again. So a tone is one rule.
const alertCss = /* css */ `
  :host {
    display: block;
    font-size: var(--param-large-font-size);
    font-family: var(--param-font-family);
  }

  :host([hidden]) {
    display: none;
  }

  .alert {
    display: flex;
    align-items: flex-start;
    gap: 0.625em;
    box-sizing: border-box;
    padding: 0.625em 0.875em;
    border: 1px solid color-mix(in srgb, currentColor 40%, var(--param-background-color));
    border-radius: var(--param-popup-border-radius);
    background: color-mix(in srgb, currentColor 9%, var(--param-background-color));
    color: var(--param-accent-color);
  }

  .alert[data-tone='success'] {
    color: light-dark(#2b8a3e, #69db7c);
  }

  .alert[data-tone='warning'] {
    color: light-dark(#b35c00, #ffb35c);
  }

  .alert[data-tone='danger'] {
    color: var(--param-danger-color);
  }

  :host([banner]) .alert {
    border-width: 0 0 1px;
    border-radius: 0;
  }

  .icon {
    flex: none;
    width: 1.25em;
    height: 1.25em;
    margin-top: 0.0625em;
    background: currentColor;
    mask: center / contain no-repeat;
  }

  ${alertTones.map((tone) => `.alert[data-tone='${tone}'] .icon { mask-image: ${toneIcons[tone]}; }`).join('\n')}

  .text {
    flex: 1 1 auto;
    min-width: 0;
    color: var(--param-text-color);
    font-size: var(--param-font-size);
    line-height: 1.5;
    overflow-wrap: anywhere;
  }

  .heading {
    font-weight: 600;
  }

  .actions {
    display: flex;
    flex: none;
    align-items: center;
    gap: 0.5em;
    font-size: var(--param-font-size);
  }

  /* The close button: this package's subtle button with only its icon, as high as a line of the message. */
  .close {
    flex: none;
    margin: -0.125em -0.25em -0.125em 0;
  }

  .close::part(button) {
    width: 1.75em;
    height: 1.75em;
    min-height: 0;
    padding: 0;
    color: var(--param-muted-text-color);
    font-size: var(--param-large-font-size);
  }

  .close-icon {
    display: block;
    width: 1.125em;
    height: 1.125em;
    background: currentColor;
    mask: ${closeIcon} center / contain no-repeat;
  }
`;

/**
 * An alert: a message in the page's flow, in the color and with the icon of its `tone`: something the user should
 * know about what is shown (a record's state, why something is not possible, what went wrong). Its content is the
 * message, above it a short `heading`, at its end its actions (the slot `actions`). With `banner` a strip across
 * its container, e.g. above an app's navigation. With `closable` a close button at its end, which hides the alert
 * unless its `close` event is canceled. Announced by assistive tech when it appears: `warning` and
 * `danger` at once, `info` and `success` politely.
 *
 * The app registers it under a tag of its choice:
 * ```html
 * <app-alert tone="warning" heading="Not approved yet">The minutes can still be changed.</app-alert>
 * ```
 */
class AlertElement extends component({
  props: {
    tone: {
      type: String,
      default: 'info' as AlertTone,
      check: (value) => alertTones.includes(value),
      attr: { reflected: true },
    },
    heading: {
      type: String,
      default: '',
      attr: { reflected: true },
    },
    banner: {
      type: Boolean,
      default: false,
      attr: { reflected: true },
    },
    closable: {
      type: Boolean,
      default: false,
      attr: { reflected: true },
    },
  },
  styles: themedStyles(alertCss),
  events: {
    close: {
      type: Event,
    },
  },
}) implements api.AlertElement {
  readonly #host = createHost(this, () => this.#render());

  readonly #internals = this.attachInternals();

  // Not bubbling, like a dialog's `close`: an element around it may have a `close` of its own (the cockpit's).
  #close(): void {
    if (this.dispatchEvent(new Event('close', { cancelable: true }))) {
      this.hidden = true;
    }
  }

  #closeButton(): VElement {
    const text = createLocalizer(this.#host.i18n);

    return h(
      buttonTag(),
      {
        class: 'close',
        part: 'close',
        type: 'button',
        variant: 'subtle',
        'aria-label': text('alertClose', null),
        onclick: () => this.#close(),
      },
      <span class="close-icon" aria-hidden="true" />,
    );
  }

  #render(): VElement {
    const { tone, heading } = this;

    // What must not be missed interrupts, the rest waits for a pause.
    this.#internals.role = tone === 'warning' || tone === 'danger' ? 'alert' : 'status';

    return (
      <div class="alert" part="alert" data-tone={tone}>
        <span class="icon" part="icon" aria-hidden="true" />
        <div class="text">
          {heading === '' ? null : <div class="heading" part="heading">{heading}</div>}
          <div class="content" part="content">
            <slot />
          </div>
        </div>
        <span class="actions">
          <slot name="actions" />
        </span>
        {this.closable ? this.#closeButton() : null}
      </div>
    );
  }
}

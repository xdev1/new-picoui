import type { ThemedStyles } from './component.js';
import { css } from './component.js';
import { themedStyles } from './stylesheet.js';

export { buttonStyles, menuButtonStyles };

// The look of the design language's `.ui-button` and its variants (the host's `variant` and `size`), read from its
// `--ui-*` tokens, each with its default as the fallback (`withUiFallbacks`).
const buttonStyles = css`
  :host {
    display: inline-flex;
    vertical-align: middle;
  }

  :host([hidden]) {
    display: none;
  }

  .button {
    flex: 1;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 0.5em;
    /* As high as a field of the same text size (32px at the medium size). In em: the size sets only the text size, the
       padding follows it. */
    padding: 0.375em 1em;
    border: 1px solid var(--param-border-color);
    border-radius: var(--param-button-border-radius);
    background-color: var(--param-field-background-color);
    color: var(--param-field-text-color);
    font: inherit;
    font-size: var(--param-font-size);
    line-height: 1.4;
    cursor: pointer;

    /* A line of text without a width (nor the gap after it), so a button with only an icon is as high as the others. */
    &::before {
      content: '\200b';
      margin-inline-end: -0.5em;
    }

    &:hover:not(:disabled) {
      background-color: var(--param-hover-background-color);
    }

    &:active:not(:disabled) {
      background-color: var(--param-active-background-color);
    }

    &:disabled {
      opacity: 0.5;
      cursor: default;
    }

    /* Only the look of a disabled button (the host's \`aria-disabled\`): it still takes the focus and clicks. */
    &[aria-disabled='true'] {
      opacity: 0.5;
      cursor: default;
    }

    &:focus-visible {
      outline: 2px solid var(--param-accent-color);
      outline-offset: var(--param-focus-ring-offset);
    }
  }

  :host([size='small']) .button {
    font-size: var(--param-small-font-size);
  }

  :host([size='large']) .button {
    font-size: var(--param-large-font-size);
    font-family: var(--param-font-family);
  }

  /* The main action: filled in the accent; hovered and pressed a step towards the background. */
  :host([variant='primary']) .button {
    border-color: var(--param-accent-color);
    background-color: var(--param-accent-color);
    color: var(--param-accent-text-color);

    &:hover:not(:disabled) {
      background-color: color-mix(in srgb, var(--param-accent-color) 85%, var(--param-background-color));
    }

    &:active:not(:disabled) {
      background-color: color-mix(in srgb, var(--param-accent-color) 72%, var(--param-background-color));
    }

    /* A fill in the ring's color: the ring at a gap, whatever the theme's offset. */
    &:focus-visible {
      outline-offset: 1px;
    }
  }

  /* A destructive main action: filled in the danger color, its ring too (an accent ring next to red looks foreign). */
  :host([variant='danger']) .button {
    border-color: var(--param-danger-color);
    background-color: var(--param-danger-color);
    color: var(--param-accent-text-color);

    &:hover:not(:disabled) {
      background-color: color-mix(in srgb, var(--param-danger-color) 85%, var(--param-background-color));
    }

    &:active:not(:disabled) {
      background-color: color-mix(in srgb, var(--param-danger-color) 72%, var(--param-background-color));
    }

    &:focus-visible {
      outline-color: var(--param-danger-color);
      outline-offset: 1px;
    }
  }

  /* A quiet action: no background and no border (transparent, so it is as large as the others) until hovered. */
  :host([variant='subtle']) .button {
    border-color: transparent;
    background-color: transparent;

    /* Again: the rule above is as specific as the base's hover, and comes later. */
    &:hover:not(:disabled) {
      background-color: var(--param-hover-background-color);
    }

    &:active:not(:disabled) {
      background-color: var(--param-active-background-color);
    }
  }

  /* Like a link: the accent, no padding, background or border; hovered, a stroke around the letters (bold without
     widening); pressed, a darker accent (towards the text's color). Its ring further out, as it has no padding. */
  :host([variant='link']) .button {
    padding: 0;
    border-color: transparent;
    border-radius: 0;
    color: var(--param-accent-color);

    &,
    &:hover:not(:disabled),
    &:active:not(:disabled) {
      background-color: transparent;
    }

    &:hover:not(:disabled) {
      -webkit-text-stroke: 0.04em currentColor;
    }

    &:active:not(:disabled) {
      color: color-mix(in srgb, var(--param-accent-color) 80%, var(--param-text-color));
    }

    &:focus-visible {
      outline-offset: 4px;
    }
  }
`;

// The menu button: the button with a chevron at its end, turned while the menu is open.
const MENU_BUTTON_CSS = /* css */ `
  .chevron {
    display: inline-grid;
    margin-inline-end: -0.25em;

    & svg {
      width: 1em;
      height: 1em;
      transition: rotate 0.15s;
    }
  }

  :host([chevronless]) .chevron {
    display: none;
  }

  .button[aria-expanded='true'] .chevron svg {
    rotate: 180deg;
  }

  @media (prefers-reduced-motion: reduce) {
    .chevron svg {
      transition: none;
    }
  }
`;

// The menu button's: the button's and the chevron.
const menuButtonStyles: ThemedStyles = themedStyles(buttonStyles.source + MENU_BUTTON_CSS);

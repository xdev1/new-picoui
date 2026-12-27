import type { ThemedStyles } from './component.js';
import { css } from './component.js';
import { themedStyles } from './stylesheet.js';

export { buttonStyles, menuButtonStyles };

// The look of the design language's `.ui-button` and its variants (the host's `variant`, `danger` and `size`), its values
// the theme's.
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
    border: 1px solid var(--ui-border-color);
    border-radius: var(--ui-button-border-radius);
    background-color: var(--ui-field-background-color);
    color: var(--ui-field-text-color);
    font: inherit;
    font-size: var(--ui-font-size);
    line-height: 1.4;
    cursor: pointer;

    /* A line of text without a width (nor the gap after it), so a button with only an icon is as high as the others. */
    &::before {
      content: '\200b';
      margin-inline-end: -0.5em;
    }

    &:hover:not(:disabled) {
      background-color: var(--ui-hover-background-color);
    }

    &:active:not(:disabled) {
      background-color: var(--ui-active-background-color);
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
      outline: 2px solid var(--ui-accent-color);
      outline-offset: var(--ui-focus-ring-offset);
    }
  }

  :host([size='small']) .button {
    font-size: var(--ui-small-font-size);
  }

  :host([size='large']) .button {
    font-size: var(--ui-large-font-size);
    font-family: var(--ui-font-family);
  }

  /* A touch screen: a finger needs 44px. A button with a text is that high (and at least as wide); a small one, a
     link and one with only an icon keep their look, in a row of them as in a text, and only their area to tap
     grows, around their middle. */
  @media (pointer: coarse) {
    .button {
      position: relative;

      &::after {
        content: '';
        position: absolute;
        inset-block-start: 50%;
        inset-inline-start: 50%;
        width: max(100%, calc(2.75 * var(--ui-large-font-size)));
        height: max(100%, calc(2.75 * var(--ui-large-font-size)));
        translate: -50% -50%;
      }

      &:dir(rtl)::after {
        translate: 50% -50%;
      }
    }

    :host(:not([size='small'], [variant='link'])) .button:not([data-icon-only]) {
      min-width: calc(2.75 * var(--ui-large-font-size));
      min-height: calc(2.75 * var(--ui-large-font-size));
    }
  }

  /* One that destroys something: the text, the border and the ring in the danger color (an accent ring next to red
     looks foreign), a tint of it under the pointer. The variants below say how loud it is. */
  :host([danger]) .button {
    border-color: var(--ui-danger-color);
    color: var(--ui-danger-color);

    &:hover:not(:disabled) {
      background-color: color-mix(in srgb, var(--ui-danger-color) 8%, var(--ui-field-background-color));
    }

    &:active:not(:disabled) {
      background-color: color-mix(in srgb, var(--ui-danger-color) 16%, var(--ui-field-background-color));
    }

    &:focus-visible {
      outline-color: var(--ui-danger-color);
    }
  }

  /* The main action: filled in the accent; hovered and pressed a step towards the background. */
  :host([variant='primary']) .button {
    border-color: var(--ui-accent-color);
    background-color: var(--ui-accent-color);
    color: var(--ui-accent-text-color);

    &:hover:not(:disabled) {
      background-color: color-mix(in srgb, var(--ui-accent-color) 85%, var(--ui-background-color));
    }

    &:active:not(:disabled) {
      background-color: color-mix(in srgb, var(--ui-accent-color) 72%, var(--ui-background-color));
    }

    /* A fill in the ring's color: the ring in the color of the text on it, inside the edge, whatever the theme's
       offset. Nothing of it is outside the button, so no scroll area cuts it. */
    &:focus-visible {
      outline-color: var(--ui-accent-text-color);
      outline-offset: -3px;
    }
  }

  /* A destructive main action: filled in the danger color. */
  :host([danger][variant='primary']) .button {
    background-color: var(--ui-danger-color);
    border-color: var(--ui-danger-color);

    &:hover:not(:disabled) {
      background-color: color-mix(in srgb, var(--ui-danger-color) 85%, var(--ui-background-color));
    }

    &:active:not(:disabled) {
      background-color: color-mix(in srgb, var(--ui-danger-color) 72%, var(--ui-background-color));
    }
  }

  /* A quiet action: no background and no border (transparent, so it is as large as the others) until hovered. */
  :host([variant='subtle']) .button {
    border-color: transparent;
    background-color: transparent;

    /* Again: the rule above is as specific as the base's hover, and comes later. Tints of the text color, not the
       theme's opaque grays: a subtle button lies on any ground (a tinted card, a gray page, a dark bar). */
    &:hover:not(:disabled) {
      background-color: color-mix(in srgb, var(--ui-text-color) 6%, transparent);
    }

    &:active:not(:disabled) {
      background-color: color-mix(in srgb, var(--ui-text-color) 12%, transparent);
    }
  }

  /* A tint without a ground below it: it may be on any surface. */
  :host([danger][variant='subtle']) .button {
    &:hover:not(:disabled) {
      background-color: color-mix(in srgb, var(--ui-danger-color) 8%, transparent);
    }

    &:active:not(:disabled) {
      background-color: color-mix(in srgb, var(--ui-danger-color) 16%, transparent);
    }
  }

  /* Like a link: the accent, no background or border; hovered, a fine stroke around the letters (a bit bolder without
     widening); pressed, a darker accent (towards the text's color). Its ring at a gap (the link element's), as it has
     hardly any padding: the theme's offset would touch the letters. */
  :host([variant='link']) .button {
    /* Room for the ring beside the text, which stays where it is. */
    margin-inline: -0.25em;
    padding: 0 0.25em;
    border-color: transparent;
    color: var(--ui-accent-color);

    &,
    &:hover:not(:disabled),
    &:active:not(:disabled) {
      background-color: transparent;
    }

    &:hover:not(:disabled) {
      -webkit-text-stroke: 0.02em currentColor;
    }

    &:active:not(:disabled) {
      color: color-mix(in srgb, var(--ui-accent-color) 80%, var(--ui-text-color));
    }

    &:focus-visible {
      outline-offset: 2px;
    }
  }

  :host([danger][variant='link']) .button {
    color: var(--ui-danger-color);

    &:active:not(:disabled) {
      color: color-mix(in srgb, var(--ui-danger-color) 80%, var(--ui-text-color));
    }
  }
`;

// The menu button: the button with a chevron at its end, turned while the menu is open.
const menuButtonCss = /* css */ `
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
const menuButtonStyles: ThemedStyles = themedStyles(buttonStyles.source + menuButtonCss);

import type { UiTheme } from '../../api/theme.js';
import { FIELD_PARTS_CSS } from './field-parts.js';
import { themedStyleSheet } from './stylesheet.js';

export { TEXT_FIELD_CSS, textFieldStyleSheet };

// The input's look, the design language's `.ui-input` (the label, the description and the message:
// `FIELD_PARTS_CSS`), read from its `--ui-*` tokens, each with its default as the fallback (`withUiFallbacks`).
const TEXT_FIELD_CSS = /* css */ `
  .input {
    box-sizing: border-box;
    width: 100%;
    padding: 0.375em 0.625em;
    border: 1px solid var(--param-border-color);
    border-radius: var(--param-border-radius);
    background-color: var(--param-field-background-color);
    color: var(--param-field-text-color);
    font: inherit;
    line-height: 1.125rem;

    &::placeholder {
      color: var(--param-muted-text-color);
    }

    &:focus-visible {
      outline: 2px solid var(--param-accent-color);
      outline-offset: var(--param-focus-ring-offset);
    }

    &:disabled {
      opacity: 0.5;
      cursor: default;
    }

    &[aria-invalid='true'] {
      border-color: var(--param-danger-color);
    }

    &[aria-invalid='true']:focus-visible {
      outline-color: var(--param-danger-color);
    }
  }

  /* The textarea: its height set by script (its lines); it scrolls only past its most lines. */
  textarea.input {
    display: block;
    overflow-y: hidden;
    resize: none;

    &[data-scrolls] {
      overflow-y: auto;
      overscroll-behavior: none;
    }
  }

  /* The text field: the frame is the input's look (the input inside it without one), with the slot \`start\` before the
     input and the clear button after it. */
  .frame {
    display: flex;
    align-items: center;
    box-sizing: border-box;
    border: 1px solid var(--param-border-color);
    border-radius: var(--param-border-radius);
    background-color: var(--param-field-background-color);
    color: var(--param-field-text-color);

    &:focus-within {
      outline: 2px solid var(--param-accent-color);
      outline-offset: var(--param-focus-ring-offset);
    }

    &:has(.input:disabled) {
      opacity: 0.5;
    }

    &:has(.input[aria-invalid='true']) {
      border-color: var(--param-danger-color);
    }

    &:has(.input[aria-invalid='true']):focus-within {
      outline-color: var(--param-danger-color);
    }

    & .input {
      flex: 1;
      min-width: 0;
      border: 0;
      border-radius: 0;
      background: transparent;
      outline: none;

      &:disabled {
        opacity: 1;
      }
    }

    /* What the app puts before the text: as high as the frame, its content centered. */
    & ::slotted(*) {
      flex: none;
      display: flex;
      align-items: center;
      align-self: stretch;
    }
  }

  .clear-button {
    flex: none;
    display: grid;
    place-items: center;
    width: 1.25rem;
    height: 1.25rem;
    margin-inline-end: 0.375em;
    padding: 0;
    border: 0;
    border-radius: var(--param-border-radius);
    background: transparent;
    color: var(--param-muted-text-color);
    cursor: pointer;

    &:hover {
      background-color: var(--param-hover-background-color);
      color: var(--param-field-text-color);
    }

    /* As specific as \`display: grid\` above, so it comes after it. */
    &[hidden] {
      display: none;
    }

    & svg {
      width: 14px;
      height: 14px;
    }
  }

  /* The input with something at its end, inside its frame: the password's button, the email's envelope. */
  .end-control {
    position: relative;

    & .input {
      padding-inline-end: calc(1.5rem + 0.625em);
    }
  }

  .end-icon {
    position: absolute;
    inset-block: 0;
    inset-inline-end: 0.25em;
    display: grid;
    place-items: center;
    width: 1.5rem;
    color: var(--param-muted-text-color);
    pointer-events: none;

    & svg {
      width: 14px;
      height: 14px;
    }
  }

  .reveal-button {
    position: absolute;
    inset-block: 0;
    inset-inline-end: 0.25em;
    display: grid;
    place-items: center;
    width: 1.5rem;
    height: 1.5rem;
    margin-block: auto;
    padding: 0;
    border: 0;
    border-radius: var(--param-border-radius);
    background: transparent;
    color: var(--param-muted-text-color);
    cursor: pointer;

    &:hover:not(:disabled) {
      color: var(--param-field-text-color);
    }

    &:disabled {
      opacity: 0.5;
      cursor: default;
    }

    & svg {
      width: 16px;
      height: 16px;
    }
  }
`;

// One stylesheet per theme, shared by its fields.
function textFieldStyleSheet(theme: UiTheme): CSSStyleSheet {
  return themedStyleSheet(FIELD_PARTS_CSS + TEXT_FIELD_CSS, theme);
}

import type { ThemedStyles } from './component.js';
import { FIELD_PARTS_CSS } from './field-parts.js';
import { focusLineCss } from './focus-line-styles.js';
import { themedStyles } from './stylesheet.js';

export { TEXT_FIELD_CSS, textFieldStyles };

// The input's look, the design language's `.ui-input` (the label, the description and the message:
// `FIELD_PARTS_CSS`), read from its `--ui-*` tokens, each with its default as the fallback (`withUiFallbacks`).
const LOOK_CSS = /* css */ `
  .input {
    box-sizing: border-box;
    width: 100%;
    padding: 0.375em 0.625em;
    border: 1px solid var(--param-border-color);
    border-bottom-color: var(--param-field-border-bottom-color);
    border-radius: var(--param-border-radius);
    background-color: var(--param-field-background-color);
    color: var(--param-field-text-color);
    font: inherit;
    font-size: var(--param-font-size);
    line-height: 1.4;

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

  /* The textarea: as high as its lines, from its least to its most (inline, by its \`rows\` and \`maxRows\`); it
     scrolls only past its most lines. */
  textarea.input {
    display: block;
    field-sizing: content;
    overflow-y: auto;
    overscroll-behavior: none;
    resize: none;
  }

  /* The text field: the frame is the input's look (the input inside it without one), with the slot \`start\` before the
     input and the clear button after it. */
  .frame {
    display: flex;
    align-items: center;
    box-sizing: border-box;
    border: 1px solid var(--param-border-color);
    border-bottom-color: var(--param-field-border-bottom-color);
    border-radius: var(--param-border-radius);
    background-color: var(--param-field-background-color);
    color: var(--param-field-text-color);
    font-size: var(--param-font-size);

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
    width: 1.25em;
    height: 1.25em;
    margin-inline-end: 0.3em;
    padding: 0;
    border: 0;
    border-radius: var(--param-border-radius);
    background: transparent;
    color: var(--param-muted-text-color);
    font-size: var(--param-large-font-size);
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
      width: 0.875em;
      height: 0.875em;
    }
  }

  /* The input with something at its end, inside its frame: the password's button, the email's envelope. */
  .end-control {
    position: relative;

    & .input {
      padding-inline-end: 2.35em;
    }
  }

  .end-icon {
    position: absolute;
    inset-block: 0;
    inset-inline-end: 0.25em;
    display: grid;
    place-items: center;
    width: 1.5em;
    color: var(--param-muted-text-color);
    pointer-events: none;

    & svg {
      width: 0.875em;
      height: 0.875em;
    }
  }

  .reveal-button {
    position: absolute;
    inset-block: 0;
    inset-inline-end: 0.25em;
    display: grid;
    place-items: center;
    width: 1.5em;
    height: 1.5em;
    margin-block: auto;
    padding: 0;
    border: 0;
    border-radius: var(--param-border-radius);
    background: transparent;
    color: var(--param-muted-text-color);
    font-size: var(--param-large-font-size);
    cursor: pointer;

    &:hover:not(:disabled) {
      color: var(--param-field-text-color);
    }

    &:disabled {
      opacity: 0.5;
      cursor: default;
    }

    & svg {
      width: 1em;
      height: 1em;
    }
  }
`;

// The input without a frame around it, and the frame.
const FOCUS_LINE_CSS = focusLineCss({
  frame: '.input:not(.frame *)',
  focused: ':focus-visible',
  invalid: '[aria-invalid=\'true\']',
}) + focusLineCss({ frame: '.frame', focused: ':focus-within', invalid: ':has(.input[aria-invalid=\'true\'])' });

const TEXT_FIELD_CSS = LOOK_CSS + FOCUS_LINE_CSS;

// The fields of text's stylesheet: the field parts' and their own.
const textFieldStyles: ThemedStyles = themedStyles(FIELD_PARTS_CSS + TEXT_FIELD_CSS);

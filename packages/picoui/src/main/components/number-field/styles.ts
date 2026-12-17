import type { ThemedStyles } from '../shared/component.js';
import { FIELD_PARTS_CSS } from '../shared/field-parts.js';
import { themedStyles } from '../shared/stylesheet.js';
import { TEXT_FIELD_CSS } from '../shared/text-field-styles.js';

export { numberFieldStyles };

// The text field's input, and the step buttons at its end (with a step): inside the input's frame, which leaves them
// room.
const CSS = /* css */ `
  .control {
    position: relative;
  }

  .control[data-steps] .input {
    padding-inline-end: 4.1em;
  }

  .steps {
    position: absolute;
    inset-block: 0;
    inset-inline-end: 0.25em;
    display: flex;
    align-items: center;
    gap: 0.125em;

    &[hidden] {
      display: none;
    }
  }

  .step-button {
    display: grid;
    place-items: center;
    width: 1.5em;
    height: 1.5em;
    padding: 0;
    border: 0;
    border-radius: var(--param-border-radius);
    background: transparent;
    color: var(--param-muted-text-color);
    font-size: var(--param-large-font-size);
    cursor: pointer;
    touch-action: manipulation;

    &:hover:not(:disabled) {
      background-color: var(--param-hover-background-color);
      color: var(--param-field-text-color);
    }

    &:disabled {
      opacity: 0.5;
      cursor: default;
    }

    & svg {
      width: 0.875em;
      height: 0.875em;
    }
  }
`;

// The text field's stylesheet and the step buttons.
const numberFieldStyles: ThemedStyles = themedStyles(FIELD_PARTS_CSS + TEXT_FIELD_CSS + CSS);

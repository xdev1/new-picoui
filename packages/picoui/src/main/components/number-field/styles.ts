import type { UiTheme } from '../../api/theme.js';
import { FIELD_PARTS_CSS } from '../shared/field-parts.js';
import { themedStyleSheet } from '../shared/stylesheet.js';
import { TEXT_FIELD_CSS } from '../shared/text-field-styles.js';

export { numberFieldStyleSheet };

// The text field's input, and the step buttons at its end (with a step): inside the input's frame, which leaves them
// room.
const CSS = /* css */ `
  .control {
    position: relative;
  }

  .control[data-steps] .input {
    padding-inline-end: calc(3.25rem + 0.375em);
  }

  .steps {
    position: absolute;
    inset-block: 0;
    inset-inline-end: 0.25em;
    display: flex;
    align-items: center;
    gap: 0.125rem;

    &[hidden] {
      display: none;
    }
  }

  .step-button {
    display: grid;
    place-items: center;
    width: 1.5rem;
    height: 1.5rem;
    padding: 0;
    border: 0;
    border-radius: var(--param-border-radius);
    background: transparent;
    color: var(--param-muted-text-color);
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
      width: 14px;
      height: 14px;
    }
  }
`;

// One stylesheet per theme, shared by its fields.
function numberFieldStyleSheet(theme: UiTheme): CSSStyleSheet {
  return themedStyleSheet(FIELD_PARTS_CSS + TEXT_FIELD_CSS + CSS, theme);
}

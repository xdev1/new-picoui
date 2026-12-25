import type { ThemedStyles } from './component.js';
import { fieldPartsCss, touchFieldCss } from './field-parts.js';
import { focusLineCss } from './focus-line-styles.js';
import { themedStyles } from './stylesheet.js';

export { choiceFieldStyles };

// The frame of the chips, the input and the buttons: the design language's `.ui-input` (the label, the description and
// the message: `fieldPartsCss`), its values the theme's. The frame is
// the popup's anchor; the popup itself is the combo's (`POPUP_THEME`), in the same shadow root.
const css = /* css */ `
  .frame {
    display: flex;
    align-items: center;
    gap: 0.3em;
    box-sizing: border-box;
    min-height: calc(1.4em + 0.75em + 2px);
    padding: 0.1875em 0.375em 0.1875em 0.625em;
    border: 1px solid var(--ui-border-color);
    border-bottom-color: var(--ui-field-border-bottom-color);
    border-radius: var(--ui-border-radius);
    background-color: var(--ui-field-background-color);
    color: var(--ui-field-text-color);
    font-size: var(--ui-font-size);
    line-height: 1.4;

    &:focus-within {
      outline: 2px solid var(--ui-accent-color);
      outline-offset: var(--ui-focus-ring-offset);
    }

    &[data-disabled] {
      opacity: 0.5;
    }

    &[data-invalid] {
      border-color: var(--ui-danger-color);
    }

    &[data-invalid]:focus-within {
      outline-color: var(--ui-danger-color);
    }
  }

  .values {
    display: flex;
    flex: 1 1 auto;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.3em;
    min-width: 0;

    /* The values as text: one line, which the text gives way on. */
    &:has(.values-text) {
      flex-wrap: nowrap;
    }
  }

  .input {
    flex: 1 1 7em;
    min-width: 7em;
    padding: 0.1875em 0;
    border: 0;
    background: transparent;
    color: inherit;
    font: inherit;
    outline: none;

    &::placeholder {
      color: var(--ui-muted-text-color);
    }

    /* A select: nothing to type, so no caret. */
    &:read-only:not(:disabled) {
      caret-color: transparent;
      cursor: pointer;
    }
  }

  /* A subtle select: a quiet control, not a form field: no frame, a background only under the pointer, the size of the
     text around it, as wide as its value (\`field-sizing\`: its text, else its placeholder). */
  :host([variant='subtle']) {
    display: inline-block;
    vertical-align: middle;
    font-size: inherit;

    & .frame {
      display: inline-flex;
      max-width: 100%;
      padding-inline: 0.5em 0.25em;
      border-color: transparent;
      border-radius: var(--ui-button-border-radius);
      background-color: transparent;
      color: inherit;
      font-size: inherit;
      cursor: pointer;
      transition: background-color 0.1s;

      &:hover:not([data-disabled]) {
        background-color: var(--ui-hover-background-color);
      }

      &[data-invalid] {
        border-color: var(--ui-danger-color);
      }
    }

    & .input {
      flex: 0 1 auto;
      min-width: 0;
      field-sizing: content;
      font-variant-numeric: inherit;
      text-overflow: ellipsis;
    }

    & .icon-button {
      color: inherit;

      &:hover:not(:disabled) {
        background-color: transparent;
        color: inherit;
      }
    }
  }

  .chips {
    display: contents;
  }

  .chip {
    display: inline-flex;
    align-items: center;
    gap: 0.125em;
    max-width: 100%;
    padding-inline: 0.5em 0.125em;
    border-radius: var(--ui-border-radius);
    background-color: var(--ui-active-background-color);
    font-size: var(--ui-font-size);
    line-height: 1.6;
  }

  /* The rest of the values: like a chip, without a remove button. */
  .chip-more {
    padding-inline: 0.5em;
  }

  .visually-hidden {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  /* The values as text (\`maxChips\` 0): one line, cut off with an ellipsis; the input keeps its least width. */
  .values-text {
    flex: 0 1 auto;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .chip-label {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .icon-button {
    flex: none;
    display: grid;
    place-items: center;
    width: 1.25em;
    height: 1.25em;
    padding: 0;
    border: 0;
    border-radius: var(--ui-border-radius);
    background: transparent;
    color: var(--ui-muted-text-color);
    font-size: var(--ui-large-font-size);
    cursor: pointer;

    &:hover:not(:disabled) {
      background-color: var(--ui-hover-background-color);
      color: var(--ui-field-text-color);
    }

    &:disabled {
      cursor: default;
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

  .chip .icon-button {
    width: 1.05em;
    height: 1.05em;
    color: inherit;
  }

  .option-label {
    display: block;
  }

  .option-description {
    display: block;
    color: var(--ui-muted-text-color);
    font-size: 0.85em;
  }
`;

// The choice fields' stylesheet: the field parts' and their own.
const choiceFieldStyles: ThemedStyles = themedStyles(
  fieldPartsCss + css
    // Not a subtle select: it has no frame.
    + focusLineCss({
      frame: ':host(:not([variant=\'subtle\'])) .frame',
      focused: ':focus-within',
      invalid: '[data-invalid]',
    })
    + touchFieldCss,
);

import type { ThemedStyles } from '../shared/component.js';
import { fieldPartsCss, touchFieldCss } from '../shared/field-parts.js';
import { focusLineCss } from '../shared/focus-line-styles.js';
import { themedStyles } from '../shared/stylesheet.js';

export { dateFieldStyles };

// The field: a button in the design language's `.ui-input` look with the value (or the placeholder), the clear button
// and the calendar icon; the popover with the date picker, placed at the button by anchor positioning (its name set
// inline: one per field). Its values the theme's.
const css = /* css */ `
  .frame {
    display: flex;
    align-items: center;
    gap: 0.3em;
    box-sizing: border-box;
    padding-inline-end: 0.375em;
    border: 1px solid var(--ui-border-color);
    border-bottom-color: var(--ui-field-border-bottom-color);
    border-radius: var(--ui-border-radius);
    background-color: var(--ui-field-background-color);
    color: var(--ui-field-text-color);
    font-size: var(--ui-font-size);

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

  /* As high as a text field also when empty (the placeholder may be ''). */
  /* Empty, a zero-width space keeps the button's text line: its baseline (a label beside it lines up), its height. */
  #value:empty::before {
    content: '\\200b';
  }

  .input {
    flex: 1;
    min-width: 0;
    min-height: calc(1.4em + 0.75em);
    padding: 0.375em 0 0.375em 0.625em;
    border: 0;
    background: transparent;
    color: inherit;
    font: inherit;
    line-height: 1.4;
    text-align: start;
    cursor: pointer;
    outline: none;

    &:disabled {
      cursor: default;
    }
  }

  .placeholder {
    color: var(--ui-muted-text-color);
  }

  .calendar-icon {
    flex: none;
    display: grid;
    place-items: center;
    width: 1.25em;
    height: 1.25em;
    color: var(--ui-muted-text-color);
    font-size: var(--ui-large-font-size);
    pointer-events: none;

    & svg {
      width: 0.875em;
      height: 0.875em;
    }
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

    &:hover {
      background-color: var(--ui-hover-background-color);
      color: var(--ui-field-text-color);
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

  /* The picker's text size, so the \`em\` of its width (\`maxSheetCount\`) are the picker's. */
  .calendar {
    font-size: var(--ui-font-size);
  }

  /* A range's footer, always as high as its button: what is picked so far, and Clear. */
  .footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.65em;
    min-height: 2.35em;
    margin-top: 0.35em;
    font-size: var(--ui-small-font-size);

    &[hidden] {
      display: none;
    }
  }

  .picked {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .footer-button {
    flex: none;
    height: 2.35em;
    padding: 0 1em;
    border: 1px solid var(--ui-border-color);
    border-radius: var(--ui-button-border-radius);
    background: transparent;
    color: var(--ui-field-text-color);
    font: inherit;
    cursor: pointer;

    &:hover {
      background-color: var(--ui-hover-background-color);
    }

    &[hidden] {
      display: none;
    }
  }

  .popup {
    position: fixed;
    inset: auto;
    margin: 4px 0;
    padding: 0.5em;
    border: 1px solid var(--ui-border-color);
    border-radius: var(--ui-popup-border-radius);
    background-color: var(--ui-field-background-color);
    color: var(--ui-field-text-color);
    box-shadow: var(--ui-popup-box-shadow);
    position-area: block-end span-inline-end;
    position-try-fallbacks: flip-block;
    position-visibility: anchors-visible;
    overscroll-behavior: none;
  }
`;

// The date field's stylesheet: the field parts' and its own.
const dateFieldStyles: ThemedStyles = themedStyles(
  fieldPartsCss + css + focusLineCss({ frame: '.frame', focused: ':focus-within', invalid: '[data-invalid]' })
    + touchFieldCss,
);

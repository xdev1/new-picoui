import type { UiTheme } from '../../api/theme.js';
import { createComboTheme } from './combo/combo-theme.js';
import type { ComboTheme } from './combo/types.js';
import type { ThemedStyles } from './component.js';
import { FIELD_PARTS_CSS } from './field-parts.js';
import { focusLineCss } from './focus-line-styles.js';
import { themedStyles } from './stylesheet.js';

export { choiceFieldStyles, popupThemeOf };

// The frame of the chips, the input and the buttons: the design language's `.ui-input` (the label, the description and
// the message: `FIELD_PARTS_CSS`), read from its `--ui-*` tokens, each with its default as the fallback. The frame is
// the popup's anchor; the popup itself is the combo's (`POPUP_THEME`), in the same shadow root.
const CSS = /* css */ `
  .frame {
    display: flex;
    align-items: center;
    gap: 0.3em;
    box-sizing: border-box;
    min-height: calc(1.4em + 0.75em + 2px);
    padding: 0.1875em 0.375em 0.1875em 0.625em;
    border: 1px solid var(--param-border-color);
    border-bottom-color: var(--param-field-border-bottom-color);
    border-radius: var(--param-border-radius);
    background-color: var(--param-field-background-color);
    color: var(--param-field-text-color);
    font-size: var(--param-font-size);
    line-height: 1.4;

    &:focus-within {
      outline: 2px solid var(--param-accent-color);
      outline-offset: var(--param-focus-ring-offset);
    }

    &[data-disabled] {
      opacity: 0.5;
    }

    &[data-invalid] {
      border-color: var(--param-danger-color);
    }

    &[data-invalid]:focus-within {
      outline-color: var(--param-danger-color);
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
      color: var(--param-muted-text-color);
    }

    &:read-only:not(:disabled) {
      cursor: pointer;
    }
  }

  /* The input and its sizer: no box of its own, except in a field as wide as its value (below). */
  .input-box {
    display: contents;
  }

  .sizer {
    display: none;
  }

  /* A subtle select: a quiet control, not a form field: no frame, a background only under the pointer, the size of the
     text around it, as wide as its value (the sizer has the input's text, the input lies over it). */
  :host([variant='subtle']) {
    display: inline-block;
    vertical-align: middle;
    font-size: inherit;

    & .frame {
      display: inline-flex;
      max-width: 100%;
      padding-inline: 0.5em 0.25em;
      border-color: transparent;
      border-radius: var(--param-button-border-radius);
      background-color: transparent;
      color: inherit;
      font-size: inherit;
      cursor: pointer;
      transition: background-color 0.1s;

      &:hover:not([data-disabled]) {
        background-color: var(--param-hover-background-color);
      }

      &[data-invalid] {
        border-color: var(--param-danger-color);
      }
    }

    & .input-box {
      display: inline-grid;
      min-width: 0;
    }

    & .sizer,
    & .input {
      grid-area: 1 / 1;
      padding: 0.1875em 0;
      font: inherit;
      white-space: pre;
    }

    & .sizer {
      display: block;
      visibility: hidden;
    }

    /* Only the sizer gives the width: the input's own (its \`size\`) must not count. */
    & .input {
      flex: none;
      width: 0;
      min-width: 100%;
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
    border-radius: var(--param-border-radius);
    background-color: var(--param-active-background-color);
    font-size: var(--param-font-size);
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
    border-radius: var(--param-border-radius);
    background: transparent;
    color: var(--param-muted-text-color);
    font-size: var(--param-large-font-size);
    cursor: pointer;

    &:hover:not(:disabled) {
      background-color: var(--param-hover-background-color);
      color: var(--param-field-text-color);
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
    color: var(--param-muted-text-color);
    font-size: 0.85em;
  }
`;

// The combo's popup in the forms' theme, one per theme.
const popupThemes = new WeakMap<UiTheme, ComboTheme>();

function popupThemeOf(theme: UiTheme): ComboTheme {
  let popupTheme = popupThemes.get(theme);

  if (popupTheme === undefined) {
    popupTheme = createComboTheme({
      backgroundColor: theme.fieldBackgroundColor,
      borderColor: theme.borderColor,
      borderRadius: theme.borderRadius,
      boxShadow: theme.popupBoxShadow,
      fontSize: theme.fontSize,
      groupTextColor: theme.mutedTextColor,
      optionActiveBackgroundColor: theme.hoverBackgroundColor,
      optionBorderRadius: theme.borderRadius,
      selectionMarkColor: theme.accentColor,
      statusTextColor: theme.mutedTextColor,
      textColor: theme.fieldTextColor,
    });
    popupThemes.set(theme, popupTheme);
  }

  return popupTheme;
}

// The choice fields' stylesheet: the field parts' and their own.
const choiceFieldStyles: ThemedStyles = themedStyles(
  FIELD_PARTS_CSS + CSS
    // Not a subtle select: it has no frame.
    + focusLineCss({
      frame: ':host(:not([variant=\'subtle\'])) .frame',
      focused: ':focus-within',
      invalid: '[data-invalid]',
    }),
);

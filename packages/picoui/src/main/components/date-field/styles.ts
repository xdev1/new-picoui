import type { UiTheme } from '../../api/theme.js';
import type { ThemedStyles } from '../shared/component.js';
import { FIELD_PARTS_CSS } from '../shared/field-parts.js';
import { focusLineCss } from '../shared/focus-line-styles.js';
import { themedStyles } from '../shared/stylesheet.js';
import type { DatePickerTheme } from './date-picker/index.js';
import { createDatePickerTheme } from './date-picker/index.js';

export { dateFieldStyles, pickerThemeOf };

// The field: a button in the design language's `.ui-input` look with the value (or the placeholder), the clear button
// and the calendar icon; the popover with the date picker, placed at the button by anchor positioning (its name set
// inline: one per field). Read from the `--ui-*` tokens, each with its default as the fallback.
const CSS = /* css */ `
  .frame {
    display: flex;
    align-items: center;
    gap: 0.3em;
    box-sizing: border-box;
    padding-inline-end: 0.375em;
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
    color: var(--param-muted-text-color);
  }

  .calendar-icon {
    flex: none;
    display: grid;
    place-items: center;
    width: 1.25em;
    height: 1.25em;
    color: var(--param-muted-text-color);
    font-size: var(--param-large-font-size);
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

  /* The picker's text size, so the \`em\` of its width (\`maxSheetCount\`) are the picker's. */
  .calendar {
    font-size: var(--param-font-size);
  }

  /* A range's footer, always as high as its button: what is picked so far, and Clear. */
  .footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.65em;
    min-height: 2.35em;
    margin-top: 0.35em;
    font-size: var(--param-small-font-size);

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
    border: 1px solid var(--param-border-color);
    border-radius: var(--param-button-border-radius);
    background: transparent;
    color: var(--param-field-text-color);
    font: inherit;
    cursor: pointer;

    &:hover {
      background-color: var(--param-hover-background-color);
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
    border: 1px solid var(--param-border-color);
    border-radius: var(--param-popup-border-radius);
    background-color: var(--param-field-background-color);
    color: var(--param-field-text-color);
    box-shadow: var(--param-popup-box-shadow);
    position-area: block-end span-inline-end;
    position-try-fallbacks: flip-block;
    position-visibility: anchors-visible;
    overscroll-behavior: none;
  }
`;

// The date picker in the forms' theme, one per theme.
const pickerThemes = new WeakMap<UiTheme, DatePickerTheme>();

function pickerThemeOf(theme: UiTheme): DatePickerTheme {
  let pickerTheme = pickerThemes.get(theme);

  if (pickerTheme === undefined) {
    pickerTheme = createDatePickerTheme({
      borderColor: theme.dividerColor,
      // The cells are small buttons: never rounder than the default (a theme's pill buttons would make round cells).
      buttonBorderRadius: `min(${theme.buttonBorderRadius}, 5px)`,
      cellAdjacentTextColor: theme.mutedTextColor,
      cellCurrentTextColor: theme.accentColor,
      cellHighlightedBackgroundColor: theme.highlightBackgroundColor,
      cellHoverBackgroundColor: theme.hoverBackgroundColor,
      cellHoverTextColor: theme.fieldTextColor,
      cellInRangeBackgroundColor: `color-mix(in srgb, ${theme.accentColor} 15%, transparent)`,
      cellSelectedBackgroundColor: theme.accentColor,
      cellSelectedHoverBackgroundColor: `color-mix(in srgb, ${theme.accentColor} 85%, ${theme.backgroundColor})`,
      cellSelectedTextColor: theme.accentTextColor,
      focusRingColor: theme.accentColor,
      fontSize: theme.fontSize,
      headerActiveBackgroundColor: theme.activeBackgroundColor,
      headerActiveTextColor: theme.fieldTextColor,
      headerHoverBackgroundColor: theme.hoverBackgroundColor,
      headerHoverTextColor: theme.fieldTextColor,
      headerTextColor: theme.mutedTextColor,
    });
    pickerThemes.set(theme, pickerTheme);
  }

  return pickerTheme;
}

// The date field's stylesheet: the field parts' and its own.
const dateFieldStyles: ThemedStyles = themedStyles(
  FIELD_PARTS_CSS + CSS + focusLineCss({ frame: '.frame', focused: ':focus-within', invalid: '[data-invalid]' }),
);

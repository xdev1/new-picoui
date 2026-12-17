import type { UiTheme } from '../../api/theme.js';
import type { ThemedStyles } from './component.js';
import { FIELD_PARTS_CSS } from './field-parts.js';
import { themedStyleSheet, themedStyles } from './stylesheet.js';

export { checkFieldStyleSheet, checkFieldStyles };

// The checkbox, the radio and the switch drawn by us, the same in every browser (the design language's `.ui-checkbox` and
// `.ui-radio`): a square or a circle with the border of the controls; checked, filled in the accent color with the
// check mark or the dot in the text on the accent. An option: the box, then its label and description.
const CSS = /* css */ `
  /* A checkbox or switch in a form layout with the labels aside: in the fields' column, its label after its box. */
  :host(:state(aside-control)) {
    grid-column: 2;
  }

  .options {
    display: flex;
    flex-direction: column;
    gap: 0.5em;

    &[data-orientation='horizontal'] {
      flex-direction: row;
      flex-wrap: wrap;
      column-gap: 1.25em;
    }
  }

  .option {
    display: grid;
    grid-template-columns: auto 1fr;
    column-gap: 0.6em;
    align-items: start;
    /* Only as wide as its box and text (the field fills its container): a click beside it changes nothing. */
    align-self: flex-start;
    font-size: var(--param-font-size);
    line-height: 1.43;
    cursor: pointer;

    &:has(> :disabled) {
      color: var(--param-muted-text-color);
      cursor: default;
    }
  }

  .option-text {
    display: flex;
    flex-direction: column;
  }

  .option-description {
    color: var(--param-muted-text-color);
    font-size: var(--param-small-font-size);
    line-height: 1.3;
  }

  /* Indented to the labels, under the boxes' column. */
  .indented {
    margin-inline-start: 2em;
  }

  .checkbox,
  .radio {
    box-sizing: border-box;
    flex: none;
    width: 1em;
    height: 1em;
    margin: 0.125em 0 0;
    border: 1px solid var(--param-border-color);
    background-color: var(--param-field-background-color);
    font-size: var(--param-large-font-size);
    appearance: none;
    cursor: pointer;

    &:hover {
      background-color: var(--param-hover-background-color);
    }

    &:focus-visible {
      outline: 2px solid var(--param-accent-color);
      outline-offset: var(--param-focus-ring-offset);
    }

    /* A fill in the ring's color: the ring at a gap, whatever the theme's offset. */
    &:is(:checked, :indeterminate):focus-visible {
      outline-offset: 1px;
    }

    &:disabled {
      opacity: 0.5;
      cursor: default;
    }

    &[aria-invalid='true'] {
      border-color: var(--param-danger-color);
    }
  }

  .checkbox {
    display: inline-grid;
    place-content: center;
    border-radius: 3px;

    &::before {
      content: '';
      width: 0.75em;
      height: 0.75em;
      background-color: var(--param-accent-text-color);
      mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M5 12l5 5l10 -10'/%3E%3C/svg%3E")
        center / contain no-repeat;
      visibility: hidden;
    }

    &:checked {
      border-color: var(--param-accent-color);
      background-color: var(--param-accent-color);

      &::before {
        visibility: visible;
      }
    }

    /* Neither checked nor not (some of its rows): a short dash in place of the tick. */
    &:indeterminate {
      border-color: var(--param-accent-color);
      background-color: var(--param-accent-color);

      &::before {
        height: 2px;
        mask: none;
        visibility: visible;
      }
    }
  }

  .radio {
    border-radius: 50%;

    &:checked {
      border-color: var(--param-accent-color);
      /* The dot: 0.375em wide, with a 1px soft edge. */
      background: radial-gradient(circle, var(--param-accent-text-color) 0.1875em, transparent calc(0.1875em + 1px))
        var(--param-accent-color);
    }
  }

  /* The switch: a track with a thumb, the thumb at the end and the track in the accent color when on. */
  .switch {
    box-sizing: border-box;
    flex: none;
    display: inline-flex;
    align-items: center;
    width: 1.75em;
    height: 1em;
    margin: 0.125em 0 0;
    padding: 1px;
    border: 1px solid var(--param-border-color);
    border-radius: 999px;
    background-color: var(--param-hover-background-color);
    font-size: var(--param-large-font-size);
    appearance: none;
    cursor: pointer;
    transition: background-color 0.15s, border-color 0.15s;

    &::before {
      content: '';
      width: 0.625em;
      height: 0.625em;
      border-radius: 50%;
      background-color: var(--param-muted-text-color);
      transition: translate 0.15s, background-color 0.15s;
    }

    &:checked {
      border-color: var(--param-accent-color);
      background-color: var(--param-accent-color);

      &::before {
        background-color: var(--param-accent-text-color);
        translate: 0.75em;
      }
    }

    &:dir(rtl):checked::before {
      translate: -0.75em;
    }

    &:focus-visible {
      outline: 2px solid var(--param-accent-color);
      outline-offset: var(--param-focus-ring-offset);
    }

    /* A fill in the ring's color: the ring at a gap, whatever the theme's offset. */
    &:is(:checked, :indeterminate):focus-visible {
      outline-offset: 1px;
    }

    &:disabled {
      opacity: 0.5;
      cursor: default;
    }

    &[aria-invalid='true'] {
      border-color: var(--param-danger-color);
    }

    @media (prefers-reduced-motion: reduce) {
      &,
      &::before {
        transition: none;
      }
    }
  }

  /* Segmented (a radio group's \`appearance\`): the options as the segments of one control, in the frame of the
     controls; the chosen one in the accent. The radios stay (the browser's group, its keys), out of sight. */
  .options[data-appearance='segmented'] {
    display: inline-flex;
    flex-direction: row;
    flex-wrap: nowrap;
    gap: 0;
    align-self: flex-start;
    border: 1px solid var(--param-border-color);
    border-radius: var(--param-border-radius);
    background-color: var(--param-field-background-color);

    &[aria-invalid='true'] {
      border-color: var(--param-danger-color);
    }

    & .option {
      display: block;
      padding: 0.375em 0.75em;
      color: var(--param-field-text-color);
      line-height: 1.4;
      white-space: nowrap;

      &:not(:first-child) {
        border-inline-start: 1px solid var(--param-border-color);
      }

      &:first-child {
        border-start-start-radius: var(--param-border-radius);
        border-end-start-radius: var(--param-border-radius);
      }

      &:last-child {
        border-start-end-radius: var(--param-border-radius);
        border-end-end-radius: var(--param-border-radius);
      }

      /* Not the chosen one: it keeps the accent. */
      &:hover:not(:has(:disabled), :has(:checked)) {
        background-color: var(--param-hover-background-color);
      }

      &:has(:checked) {
        background-color: var(--param-accent-color);
        color: var(--param-accent-text-color);
      }

      &:has(:focus-visible) {
        outline: 2px solid var(--param-accent-color);
        outline-offset: var(--param-focus-ring-offset);
        position: relative;
      }

      &:has(:checked):has(:focus-visible) {
        outline-offset: 1px;
      }

      &:has(:disabled) {
        opacity: 0.5;
      }
    }

    & .radio {
      position: absolute;
      width: 1px;
      height: 1px;
      margin: 0;
      opacity: 0;
      pointer-events: none;
    }

    & .option-description {
      display: none;
    }
  }

  /* The message under the switch's label: the track is wider than a box. */
  .option:has(.switch) ~ .indented {
    margin-inline-start: 3em;
  }
`;

// One stylesheet per theme, shared by its fields.
function checkFieldStyleSheet(theme: UiTheme): CSSStyleSheet {
  return themedStyleSheet(FIELD_PARTS_CSS + CSS, theme);
}

// As a component's styles.
const checkFieldStyles: ThemedStyles = themedStyles(FIELD_PARTS_CSS + CSS);

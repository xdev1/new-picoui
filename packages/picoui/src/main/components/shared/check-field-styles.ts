import type { Theme } from '../../api/common/theme.js';
import type { ThemedStyles } from './component.js';
import { fieldPartsCss } from './field-parts.js';
import { themedStyleSheet, themedStyles } from './stylesheet.js';

export { checkFieldStyleSheet, checkFieldStyles };

// The checkbox, the radio and the switch drawn by us, the same in every browser (the design language's `.ui-checkbox` and
// `.ui-radio`): a square or a circle with the border of the controls; checked, filled in the accent color with the
// check mark or the dot in the text on the accent. An option: the box, then its label and description.
const css = /* css */ `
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
    font-size: var(--ui-font-size);
    line-height: 1.43;
    cursor: pointer;

    &:has(> :disabled) {
      color: var(--ui-muted-text-color);
      cursor: default;
    }
  }

  .option-text {
    display: flex;
    flex-direction: column;
  }

  .option-description {
    color: var(--ui-muted-text-color);
    font-size: var(--ui-small-font-size);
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
    border: 1px solid var(--ui-border-color);
    background-color: var(--ui-field-background-color);
    font-size: var(--ui-large-font-size);
    appearance: none;
    cursor: pointer;

    &:hover {
      background-color: var(--ui-hover-background-color);
    }

    &:focus-visible {
      outline: 2px solid var(--ui-accent-color);
      outline-offset: var(--ui-focus-ring-offset);
    }

    /* A fill in the ring's color: the ring in the color of the mark on it, inside the edge, whatever the theme's
       offset. */
    &:is(:checked, :indeterminate):focus-visible {
      outline-color: var(--ui-accent-text-color);
      outline-offset: -3px;
    }

    &:disabled {
      opacity: 0.5;
      cursor: default;
    }

    &[aria-invalid='true'] {
      border-color: var(--ui-danger-color);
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
      background-color: var(--ui-accent-text-color);
      mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M5 12l5 5l10 -10'/%3E%3C/svg%3E")
        center / contain no-repeat;
      visibility: hidden;
    }

    &:checked {
      border-color: var(--ui-accent-color);
      background-color: var(--ui-accent-color);

      &::before {
        visibility: visible;
      }
    }

    /* Neither checked nor not (some of its rows): a short dash in place of the tick. */
    &:indeterminate {
      border-color: var(--ui-accent-color);
      background-color: var(--ui-accent-color);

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
      border-color: var(--ui-accent-color);
      /* The dot: 0.375em wide, with a 1px soft edge. */
      background: radial-gradient(circle, var(--ui-accent-text-color) 0.1875em, transparent calc(0.1875em + 1px))
        var(--ui-accent-color);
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
    border: 1px solid var(--ui-border-color);
    border-radius: 999px;
    background-color: var(--ui-hover-background-color);
    font-size: var(--ui-large-font-size);
    appearance: none;
    cursor: pointer;
    transition: background-color 0.15s, border-color 0.15s;

    &::before {
      content: '';
      width: 0.625em;
      height: 0.625em;
      border-radius: 50%;
      background-color: var(--ui-muted-text-color);
      transition: translate 0.15s, background-color 0.15s;
    }

    &:checked {
      border-color: var(--ui-accent-color);
      background-color: var(--ui-accent-color);

      &::before {
        background-color: var(--ui-accent-text-color);
        translate: 0.75em;
      }
    }

    &:dir(rtl):checked::before {
      translate: -0.75em;
    }

    &:focus-visible {
      outline: 2px solid var(--ui-accent-color);
      outline-offset: var(--ui-focus-ring-offset);
    }

    /* A fill in the ring's color: the ring in the color of the mark on it, inside the edge, whatever the theme's
       offset. */
    &:is(:checked, :indeterminate):focus-visible {
      outline-color: var(--ui-accent-text-color);
      outline-offset: -3px;
    }

    &:disabled {
      opacity: 0.5;
      cursor: default;
    }

    &[aria-invalid='true'] {
      border-color: var(--ui-danger-color);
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
    border: 1px solid var(--ui-border-color);
    border-radius: var(--ui-border-radius);
    background-color: var(--ui-field-background-color);

    &[aria-invalid='true'] {
      border-color: var(--ui-danger-color);
    }

    & .option {
      display: block;
      padding: 0.375em 0.75em;
      color: var(--ui-field-text-color);
      line-height: 1.4;
      white-space: nowrap;

      &:not(:first-child) {
        border-inline-start: 1px solid var(--ui-border-color);
      }

      &:first-child {
        border-start-start-radius: var(--ui-border-radius);
        border-end-start-radius: var(--ui-border-radius);
      }

      &:last-child {
        border-start-end-radius: var(--ui-border-radius);
        border-end-end-radius: var(--ui-border-radius);
      }

      /* Not the chosen one: it keeps the accent. */
      &:hover:not(:has(:disabled), :has(:checked)) {
        background-color: var(--ui-hover-background-color);
      }

      &:has(:checked) {
        background-color: var(--ui-accent-color);
        color: var(--ui-accent-text-color);
      }

      &:has(:focus-visible) {
        outline: 2px solid var(--ui-accent-color);
        outline-offset: var(--ui-focus-ring-offset);
        position: relative;
      }

      &:has(:checked):has(:focus-visible) {
        outline-color: var(--ui-accent-text-color);
        outline-offset: -3px;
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

  /* With the labels aside the host is a grid: its text on the label's baseline, still only as wide as its options. */
  :host(:state(labels-aside)) .options[data-appearance='segmented'] {
    align-self: baseline;
    justify-self: start;
  }

  /* The message under the switch's label: the track is wider than a box. */
  .option:has(.switch) ~ .indented {
    margin-inline-start: 3em;
  }

  /* A touch screen: a box's row with its label is as high as a finger needs (44px); without a second line (a
     description) the box and the text are in its middle. A segment is as high by its padding. */
  @media (pointer: coarse) {
    .option {
      min-height: calc(2.75 * var(--ui-large-font-size));
    }

    .option:not(:has(.option-description:not(:empty, [hidden]))) {
      align-items: center;
    }

    .options[data-appearance='segmented'] .option {
      min-height: 0;
      padding-block: calc((2.75 * var(--ui-large-font-size) - 1.4em - 2px) / 2);
    }
  }
`;

// One stylesheet per theme, shared by its fields.
function checkFieldStyleSheet(theme: Theme): CSSStyleSheet {
  return themedStyleSheet(fieldPartsCss + css, theme);
}

// As a component's styles.
const checkFieldStyles: ThemedStyles = themedStyles(fieldPartsCss + css);

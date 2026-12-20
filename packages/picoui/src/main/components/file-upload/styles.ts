import type { FileUploadDensity } from '../../index.js';
import type { ThemedStyles } from '../shared/component.js';
import { themedStyles } from '../shared/stylesheet.js';
import { constant } from '../shared/utils.js';

export { fileUploadStyles };

// The vertical padding (in em) of the rows of the list and of the drop line, per density. Only these change. The rows
// match the data table's (4px, 8px, 16px at 14px).
const densityPadding = constant(
  {
    compact: { row: 0.286, drop: 0.571 },
    normal: { row: 0.571, drop: 0.857 },
    comfortable: { row: 1.143, drop: 1.429 },
  } as const satisfies Record<FileUploadDensity, { row: number; drop: number }>,
);

// The color of a done file: fixed, the design language's status color (the badge's `success`); the theme has none.
const successColor = 'light-dark(#2b8a3e, #69db7c)';

// The height of the empty element (the dropzone only), in the frame's text size (the theme's `fontSize`): a button's
// (2.15em and its border, 2px), the padding (per density) and the frame's border (2px).
const emptyHeight = (density: FileUploadDensity) =>
  `calc(var(--param-font-size) * ${Number((2.15 + 2 * densityPadding[density].drop).toFixed(3))} + 4px)`;

// The file upload's stylesheet source, its `var(--param-…)` the theme's values.
const fileUploadStyles: ThemedStyles = themedStyles(/* css */ `
:host {
  /* A column: our label (if any) and the frame. With a height limit on the element (e.g. \`max-height\`), the frame
     shrinks and its list scrolls, so the line below the list stays visible. Without one, it is as high as its content. */
  display: flex;
  flex-direction: column;
  color: var(--param-text-color);
  font-size: var(--param-large-font-size);
  font-family: var(--param-font-family);
  /* Nothing is selectable except the file names (see \`.name\`). Safari still needs the prefix. */
  -webkit-user-select: none;
  user-select: none;
}

:host([hidden]) {
  display: none;
}

/* Never lower than the empty element, the dropzone only (with a height limit that leaves it less, e.g. a flex item
   that shrinks): only the list gives up its room and scrolls, the dropzone stays inside the frame. In the frame's text
   size, not the host's. */
:host {
  min-height: ${emptyHeight('normal')};
}

:host([density='compact']) {
  min-height: ${emptyHeight('compact')};
}

:host([density='comfortable']) {
  min-height: ${emptyHeight('comfortable')};
}

/* A table with one line per file, and below it one line with the prompt, "Browse", the hints and "Upload all". The
   whole element is the drop target. The columns of all rows line up (subgrid). */
/* Our own label, above the element (only when it has one). */
.label {
  margin-block-end: 0.429em;
  font-size: var(--param-font-size);
  font-weight: 500;
}

/* The error text below the frame (only when there is one): the app's, or our own message of an invalid element. The
   frame turns to the danger color with it. */
.error {
  margin-block-start: 0.5em;
  color: var(--param-danger-color);
  font-size: var(--param-small-font-size);
  font-weight: 500;
}

.root {
  display: grid;
  /* The list grows with its files, up to the space the element leaves it (see \`:host\`). */
  grid-template-rows: minmax(0, auto) auto;
  grid-template-columns: minmax(0, 1fr) auto;
  grid-template-areas: 'list list' 'drop action';
  min-height: 0;
  /* For the narrow layout (see \`@container\` below). The element takes its width from outside. */
  container: file-upload / inline-size;
  border: 1px solid var(--param-divider-color);
  border-radius: var(--param-popup-border-radius);
  /* The frame's texts and the spacings around them (\`em\`). */
  font-size: var(--param-font-size);

  &[data-invalid] {
    border-color: var(--param-danger-color);
  }

  &[inert] {
    opacity: 0.6;
  }

  &[data-dragging] {
    border-color: var(--param-accent-color);
    background-color: color-mix(in srgb, var(--param-accent-color) 10%, transparent);
  }
  /* The dropzone above the list (\`dropzonePosition\`): the list's line below the dropzone. */
  &[data-dropzone-position='top'] {
    grid-template-rows: auto minmax(0, auto);
    grid-template-areas: 'drop action' 'list list';
  }
}

.dropzone {
  display: flex;
  flex-wrap: wrap;
  grid-area: drop;
  align-items: center;
  gap: 0.571em;
  padding: ${densityPadding.normal.drop}em 0.857em;

  :where(.root[data-density='compact']) & {
    padding-block: ${densityPadding.compact.drop}em;
  }

  :where(.root[data-density='comfortable']) & {
    padding-block: ${densityPadding.comfortable.drop}em;
  }
}

.prompt {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.571em;
}

/* In the text color, like the prompt next to it. */
.drop-icon {
  width: 1.143em;
  height: 1.143em;
}

.limits {
  margin-inline-start: auto;
  color: var(--param-muted-text-color);
  font-size: var(--param-small-font-size);
}

/* The package's buttons ("Browse", "Clear", "Upload all"): their icons in their text size. */
.upload-all svg {
  width: 1.143em;
  height: 1.143em;
}

/* The native buttons: a preview, the close button of its dialog. */
button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  margin: 0;
  border: 1px solid transparent;
  border-radius: var(--param-button-border-radius);
  background: none;
  color: inherit;
  font: inherit;
  cursor: pointer;

  &:focus-visible {
    outline: 2px solid var(--param-accent-color);
    outline-offset: var(--param-focus-ring-offset);
  }
}

.list-header {
  display: flex;
  grid-area: action;
  gap: 0.571em;
  align-items: center;
  padding-inline-end: 0.857em;
}

.list {
  display: grid;
  grid-area: list;
  grid-template-columns: auto minmax(0, 1fr) auto auto auto auto;
  /* The rows keep their own height when the list has less space than it needs: it scrolls. */
  grid-auto-rows: max-content;
  align-content: start;
  column-gap: 0.857em;
  min-height: 0;
  overflow: auto;
  /* No bounce at its ends (Firefox's elastic overscroll), and the page does not scroll on (2026-10-08). */
  overscroll-behavior: none;
  margin: 0;
  padding: 0;
  border-bottom: 1px solid var(--param-divider-color);
  list-style: none;

  :where(.root[data-dropzone-position='top']) & {
    border-top: 1px solid var(--param-divider-color);
    border-bottom: 0;
  }
}

.row {
  display: grid;
  grid-column: 1 / -1;
  grid-template-columns: subgrid;
  align-items: center;
  padding: ${densityPadding.normal.row}em 0.857em;

  :where(.root[data-density='compact']) & {
    padding-block: ${densityPadding.compact.row}em;
  }

  :where(.root[data-density='comfortable']) & {
    padding-block: ${densityPadding.comfortable.row}em;
  }

  /* With \`removeDone\`: a done file fades out before it leaves the list (the element's \`LEAVE_TIME\`). */
  &[data-leaving] {
    opacity: 0;
    transition: opacity 0.3s ease-in;
  }

  & + & {
    border-top: 1px solid var(--param-divider-color);
  }
}

.info,
.name-line,
.progress-line {
  display: contents;
}

.thumbnail {
  display: flex;
  position: relative;
  grid-column: 1;
  align-items: center;
  justify-content: center;
  width: 1.714em;
  height: 1.714em;
  border-radius: var(--param-border-radius);
  background-color: var(--param-hover-background-color);
  color: var(--param-muted-text-color);

  & img {
    width: 100%;
    height: 100%;
    border-radius: inherit;
    object-fit: cover;
  }

  /* A preview opens large in a dialog. The thumbnail does not clip, so the focus outline stays visible. */
  & .preview-button {
    display: block;
    width: 100%;
    height: 100%;
    padding: 0;
    border: none;
    border-radius: inherit;
    cursor: zoom-in;
  }

  & svg {
    width: 1.143em;
    height: 1.143em;
  }

  /* The icon of the status (without a preview). */
  .row[data-status='done'] & {
    color: ${successColor};
  }

  .row:is([data-status='error'], [data-status='rejected']) & {
    color: var(--param-danger-color);
  }

  & [data-icon='spinner'] {
    animation: file-upload-spin 1s linear infinite;
  }

  /* The status on a preview, in its corner. */
  & .badge {
    display: flex;
    position: absolute;
    inset-block-end: 0;
    inset-inline-end: 0;
    align-items: center;
    justify-content: center;
    width: 0.75em;
    height: 0.75em;
    border-radius: 50%;
    background-color: ${successColor};
    color: light-dark(#fff, #1a1a1a);
    pointer-events: none;

    .row:is([data-status='error'], [data-status='rejected']) & {
      background-color: var(--param-danger-color);
    }

    /* While uploading: a dot with a ring that grows and fades. */
    &[data-badge='pulse'] {
      background-color: var(--param-accent-color);
      animation: file-upload-pulse 1.2s ease-out infinite;
    }

    & svg {
      width: 0.5em;
      height: 0.5em;
      stroke-width: 3;
    }
  }
}

@keyframes file-upload-spin {
  to {
    rotate: 1turn;
  }
}

@keyframes file-upload-pulse {
  from {
    box-shadow: 0 0 0 0 color-mix(in srgb, var(--param-accent-color) 60%, transparent);
  }

  to {
    box-shadow: 0 0 0 0.3em transparent;
  }
}

@media (prefers-reduced-motion: reduce) {
  .thumbnail :is([data-icon='spinner'], [data-badge='pulse']) {
    animation: none;
  }

  .row[data-leaving] {
    transition: none;
  }
}

.name {
  grid-column: 2;
  overflow: hidden;
  font-weight: 400;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.size {
  grid-column: 3;
  color: var(--param-muted-text-color);
  font-size: var(--param-small-font-size);
}

.progress {
  grid-column: 4;
  width: 4.571em;
  height: 0.286em;
  overflow: hidden;
  border: none;
  border-radius: 999px;
  appearance: none;
  background-color: var(--param-divider-color);
  color: var(--param-accent-color);

  &::-webkit-progress-bar {
    background-color: var(--param-divider-color);
  }

  &::-webkit-progress-value {
    background-color: var(--param-accent-color);
  }

  &::-moz-progress-bar {
    background-color: var(--param-accent-color);
  }
}

.status {
  grid-column: 5;
  color: var(--param-muted-text-color);
  font-size: var(--param-small-font-size);
  font-weight: 500;

  .row[data-status='done'] & {
    color: ${successColor};
  }

  .row:is([data-status='error'], [data-status='rejected']) & {
    color: var(--param-danger-color);
  }
}

.actions {
  display: flex;
  grid-column: 6;
  /* Right-aligned, so "Remove" (always the last one) lines up in every row. */
  justify-content: flex-end;
  gap: 0.286em;
}

/* Narrow: two lines per file. The first one with the thumbnail, the name, the size and the buttons, the second one with
   the progress bar (filling the line) and the status. */
@container file-upload (width < 60em) {
  .list {
    grid-template-columns: auto minmax(0, 1fr) auto auto;
  }

  .row {
    row-gap: 0.143em;
  }

  .thumbnail,
  .name,
  .size,
  .actions {
    grid-row: 1;
  }

  .actions {
    grid-column: 4;
  }

  .progress-line {
    display: flex;
    grid-row: 2;
    grid-column: 2 / -1;
    align-items: center;
    gap: 0.857em;
  }

  .progress {
    flex: 1;
    width: auto;
    min-width: 0;
  }
}

/* A row's buttons: the package's subtle buttons, square, the icon muted until hovered. */
.action-button {
  &::part(button) {
    padding-inline: 0.5em;
    color: var(--param-muted-text-color);
  }

  &:hover::part(button) {
    color: var(--param-text-color);
  }

  & svg {
    width: 1.143em;
    height: 1.143em;
  }
}

/* The close button of the preview dialog. */
.icon-button {
  width: 2em;
  height: 2em;
  padding: 0;
  color: var(--param-muted-text-color);

  & svg {
    width: 1.143em;
    height: 1.143em;
  }

  &:hover {
    background-color: var(--param-hover-background-color);
    color: inherit;
  }
}

/* The button whose tooltip is shown (an icon button or a preview). */
[data-tooltip-anchor] {
  anchor-name: --tooltip-anchor;
}

/* The data table's look: the colors of the text and the background swapped. */
.tooltip {
  position-anchor: --tooltip-anchor;
  position-area: top;
  position-try-fallbacks: flip-block;
  inset: auto;
  margin: 0.5em;
  padding: 0.25em 0.6em;
  border: none;
  border-radius: var(--param-border-radius);
  background-color: var(--param-text-color);
  color: var(--param-background-color);
  font-size: var(--param-small-font-size);
  pointer-events: none;
}

/* A preview, large, in a modal dialog. */
.preview-dialog {
  max-width: 90vw;
  max-height: 90vh;
  padding: 0;
  overflow: hidden;
  border: 1px solid var(--param-divider-color);
  border-radius: var(--param-popup-border-radius);
  background-color: var(--param-background-color);
  color: var(--param-text-color);
  font-size: var(--param-font-size);
  /* Fades in and grows a little when it opens (\`@starting-style\` below). When it closes, \`data-closing\` plays the
     same the other way round, and the dialog is closed when that has ended. */
  transition:
    opacity 0.3s ease-out,
    scale 0.3s ease-out;

  &[data-closing] {
    opacity: 0;
    scale: 0.95;
  }

  &::backdrop {
    background-color: rgb(0 0 0 / 60%);
    transition: background-color 0.3s ease-out;
  }

  &[data-closing]::backdrop {
    background-color: transparent;
  }

  & img {
    display: block;
    max-width: calc(90vw - 2px);
    max-height: calc(90vh - 2px);
    object-fit: contain;
  }

  /* Flush in the top corner, without a gap: the dialog clips the outer corner, only the inner one is rounded. The focus
     ring goes inside, where the dialog does not clip it. */
  & .dialog-close {
    position: absolute;
    inset-block-start: 0;
    inset-inline-end: 0;
    border-radius: 0;
    border-end-start-radius: var(--param-popup-border-radius);
    background-color: var(--param-background-color);
    color: inherit;

    &:focus-visible {
      outline-offset: -2px;
    }
  }
}

@starting-style {
  .preview-dialog[open] {
    opacity: 0;
    scale: 0.95;
  }

  .preview-dialog[open]::backdrop {
    background-color: transparent;
  }
}

@media (prefers-reduced-motion: reduce) {
  .preview-dialog,
  .preview-dialog::backdrop {
    transition: none;
  }
}

/* Without anchor positioning the tooltip could not be placed next to its button. The buttons keep their accessible
   names. */
@supports not (anchor-name: --tooltip-anchor) {
  .tooltip {
    display: none;
  }
}

/* The rules above set \`display\`, which would win over the \`hidden\` attribute. */
.root [hidden] {
  display: none;
}
`);

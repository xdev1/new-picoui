import { themedStyles } from '../shared/stylesheet.js';
import { icons } from './icons.js';

export { filePickerStyles };

// A glyph is drawn as a mask in its place's color, named by `data-icon`.
const glyphRules = Object.entries(icons)
  .map(([name, image]) => `.glyph[data-icon='${name}'] { mask-image: ${image}; }`)
  .join('\n');

// Only the dialog shows, in the top layer: the element has no box. The picker's middle has a fixed height, so the
// dialog keeps its size while the user moves through folders; its parts scroll on their own.
const filePickerStyles = themedStyles(/* css */ `
  :host {
    display: contents;
  }

  .content {
    display: flex;
    flex-direction: column;
    gap: 0.625em;
    container: file-picker / inline-size;
  }

  .glyph {
    display: block;
    width: 1.125em;
    height: 1.125em;
    background: currentColor;
    mask: center / contain no-repeat;
  }

  ${glyphRules}

  /* A field whose label is its placeholder or its tooltip; the label itself only for assistive tech. */
  .search::part(label),
  .filter::part(label),
  .place-select::part(label) {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  /* Back, Forward, Up, the path, the search, then what acts on the view. */
  .toolbar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.125em 0.5em;
  }

  .group {
    display: flex;
    flex: none;
    align-items: center;
    gap: 1px;
  }

  .path {
    flex: 1 1 10em;
    min-width: 0;
  }

  .search {
    flex: 0 1 14em;
    min-width: 8em;
  }

  /* The view shown. */
  .icon-button[data-pressed] {
    border-radius: var(--ui-button-border-radius);
    background: color-mix(in srgb, var(--ui-accent-color) 12%, transparent);
    color: var(--ui-accent-color);
  }

  .place-select {
    display: none;
  }

  /* The places, the entries with the upload below them, the preview. */
  .body {
    display: flex;
    height: 24em;
    overflow: hidden;
    border: 1px solid var(--ui-divider-color);
    border-radius: var(--ui-popup-border-radius);
    background: var(--ui-field-background-color);
  }

  .side {
    box-sizing: border-box;
    flex: none;
    width: 12em;
    padding: 0.5em 0.75em;
    overflow: auto;
    overscroll-behavior: none;
    border-inline-end: 1px solid var(--ui-divider-color);
    background: var(--ui-highlight-background-color);
  }

  .main {
    display: flex;
    flex: 1 1 auto;
    flex-direction: column;
    min-width: 0;
  }

  .entries {
    flex: 1 1 0;
    min-height: 0;
    overflow: auto;
    overscroll-behavior: none;

    &:focus-visible {
      outline: 2px solid var(--ui-accent-color);
      outline-offset: -2px;
    }
  }

  .list {
    margin: 0;
    padding: 0.25em;
    list-style: none;
  }

  .row {
    display: flex;
    align-items: center;
    gap: 0.5em;
    padding: 0.25em 0.5em;
    border-radius: var(--ui-border-radius);
    color: var(--ui-text-color);
    font-size: var(--ui-font-size);
    cursor: pointer;
    user-select: none;

    &:hover {
      background: var(--ui-hover-background-color);
    }

    &[aria-selected='true'] {
      background: color-mix(in srgb, var(--ui-accent-color) 12%, transparent);
    }

    &:focus-visible {
      outline: 2px solid var(--ui-accent-color);
      outline-offset: -2px;
    }

    /* What cannot be chosen (a file while folders are chosen): still shown, so the folder is recognized. */
    &[aria-disabled='true'] {
      color: var(--ui-muted-text-color);
      cursor: default;
    }
  }

  /* The tick of a chosen entry; the others keep its room, so the rows line up. */
  .mark {
    flex: none;
    width: 1em;
    height: 1em;

    .row[aria-selected='true'] & {
      background: var(--ui-accent-color);
      mask: ${icons.check} center / contain no-repeat;
    }
  }

  .icon,
  .thumbnail {
    flex: none;
    width: 1.5em;
    height: 1.5em;
  }

  .icon {
    background: var(--ui-muted-text-color);
    mask: ${icons.file} center / contain no-repeat;

    &[data-kind='folder'] {
      background: var(--ui-accent-color);
      mask-image: ${icons.folder};
    }
  }

  .thumbnail {
    border-radius: 2px;
    background: var(--ui-hover-background-color);
    object-fit: cover;
  }

  .name {
    flex: 1 1 auto;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  /* The details: one grid for the header and the rows, so the columns line up. */
  .entries[data-view='details'] {
    display: grid;
    align-content: start;

    & .header,
    & .list,
    & .row {
      display: grid;
      grid-column: 1 / -1;
      grid-template-columns: subgrid;
    }

    & .list {
      row-gap: 1px;
    }

    & .row {
      column-gap: 0;
    }

    & .mark,
    & .icon,
    & .thumbnail {
      margin-inline-end: 0.5em;
    }

    & .message {
      grid-column: 1 / -1;
    }
  }

  .header {
    position: sticky;
    z-index: 1;
    top: 0;
    padding: 0 0.25em;
    border-bottom: 1px solid var(--ui-divider-color);
    background: var(--ui-field-background-color);
  }

  .sort {
    display: flex;
    align-items: center;
    gap: 0.25em;
    margin: 0;
    padding: 0.5em 0.75em;
    border: 0;
    background: none;
    color: var(--ui-muted-text-color);
    font: inherit;
    font-size: var(--ui-small-font-size);
    font-weight: 600;
    text-align: start;
    white-space: nowrap;
    cursor: pointer;

    &:first-child {
      grid-column: 1 / span 3;
      padding-inline-start: 0.5em;
    }

    &:hover {
      color: var(--ui-text-color);
    }

    &:focus-visible {
      outline: 2px solid var(--ui-accent-color);
      outline-offset: -2px;
    }

    &[data-align='end'] {
      justify-content: flex-end;
    }

    & .glyph {
      width: 0.875em;
      height: 0.875em;
    }

    &[data-sorted='descending'] .glyph {
      rotate: 180deg;
    }
  }

  .cell {
    padding-inline: 0.75em;
    overflow: hidden;
    color: var(--ui-muted-text-color);
    font-size: var(--ui-small-font-size);
    text-overflow: ellipsis;
    white-space: nowrap;

    &[data-align='end'] {
      text-align: end;
    }
  }

  /* The icons: tiles with a large picture, as many in a row as fit. */
  .entries[data-view='icons'] {
    & .list {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(6.5em, 1fr));
      gap: 0.25em;
      padding: 0.5em;
    }

    & .row {
      position: relative;
      flex-direction: column;
      gap: 0.375em;
      padding: 0.625em 0.375em;
      text-align: center;
    }

    & .mark {
      position: absolute;
      top: 0.375em;
      inset-inline-start: 0.375em;
    }

    & .icon,
    & .thumbnail {
      width: 3.5em;
      height: 3.5em;
    }

    & .name {
      display: -webkit-box;
      flex: none;
      max-width: 100%;
      overflow-wrap: anywhere;
      font-size: var(--ui-small-font-size);
      line-height: 1.3;
      white-space: normal;
      -webkit-box-orient: vertical;
      -webkit-line-clamp: 2;
    }

    & .message {
      grid-column: 1 / -1;
    }
  }

  /* In the entries' place while there are none. */
  .message {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 0.5em;
    padding: 3em 1em;
    color: var(--ui-muted-text-color);
    font-size: var(--ui-font-size);

    &[data-error] {
      color: var(--ui-danger-color);
    }
  }

  .upload {
    flex: none;
    max-height: 9em;
    margin: 0.5em;
  }

  .preview {
    display: flex;
    box-sizing: border-box;
    flex: none;
    flex-direction: column;
    align-items: center;
    gap: 0.75em;
    width: 14em;
    padding: 1em;
    overflow: auto;
    overscroll-behavior: none;
    border-inline-start: 1px solid var(--ui-divider-color);

    & .icon,
    & .thumbnail {
      width: 6em;
      height: 6em;
    }

    & .thumbnail {
      width: 100%;
      height: auto;
      max-height: 10em;
      object-fit: contain;
    }
  }

  .preview-name {
    max-width: 100%;
    overflow-wrap: anywhere;
    color: var(--ui-text-color);
    font-size: var(--ui-font-size);
    font-weight: 600;
    text-align: center;
  }

  .preview-empty {
    margin: auto;
    color: var(--ui-muted-text-color);
    font-size: var(--ui-font-size);
  }

  .facts {
    display: grid;
    grid-template-columns: auto 1fr;
    gap: 0.25em 0.75em;
    align-self: stretch;
    margin: 0;
    font-size: var(--ui-small-font-size);

    & dt {
      color: var(--ui-muted-text-color);
    }

    & dd {
      margin: 0;
      overflow-wrap: anywhere;
      color: var(--ui-text-color);
    }
  }

  /* The counts, and the type filter at the end. */
  .bottom {
    display: flex;
    align-items: center;
    gap: 0.75em;
    min-height: 2em;
  }

  .status {
    flex: 1 1 auto;
    color: var(--ui-muted-text-color);
    font-size: var(--ui-small-font-size);
  }

  .filter {
    flex: 0 1 16em;
  }

  /* A narrow dialog (a phone): the places as a select above the entries, no preview. */
  @container file-picker (width < 40em) {
    .side,
    .preview {
      display: none;
    }

    .place-select,
    .search {
      display: flex;
      flex: 1 1 100%;
    }
  }

  @media (pointer: coarse) {
    .entries:not([data-view='icons']) .row {
      box-sizing: border-box;
      min-height: 2.75em;
    }
  }
`);

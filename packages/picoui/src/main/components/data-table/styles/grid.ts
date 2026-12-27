export { gridCss };

// The rows as a grid: the scroll area, the header row, the lines (group headers, rows, detail rows), the empty state
// and the loading bar. A row is a subgrid of the table's columns, so a row is one box (its background, its move while
// dragged) and its cells still line up.
const gridCss = /* css */ `
  .data-table__stack {
    position: relative;
    display: flex;
    flex-direction: column;
    flex: 1;
    min-height: 0;
  }

  .data-table__table-area {
    display: flex;
    flex-direction: column;
    flex: 1;
    min-height: 0;
    transition: opacity 0.2s;

    &[inert] {
      opacity: 0.45;
    }
  }

  .data-table__scroll-area {
    position: relative;
    display: flex;
    flex-direction: column;
    flex: 1;
    min-height: 0;
    background-color: var(--ui-background-color);

    /* No frame around the rows: a line below the header, and one where the rows end, also where they scroll (a table
       with a limited height), so they never end open. Laid over the area's bottom edge: where the rows do not scroll
       it covers the last row's own line, so there is no double line and nothing more to scroll. */
    &::after {
      content: '';
      position: absolute;
      inset-inline: 0;
      bottom: 0;
      z-index: 2;
      height: 0;
      border-block-start: 1px solid var(--ui-divider-color);
      pointer-events: none;
    }

    /* Not below the empty state (it has no line) and not below cards (they have frames). */
    &:has(.data-table__empty)::after {
      display: none;
    }
  }

  &[data-cards] .data-table__scroll-area::after {
    display: none;
  }

  .data-table__scroller {
    /* The edit form is as wide as what is seen of the rows (cqi). */
    container-type: inline-size;
    flex: 1;
    min-height: 0;
    overflow: auto;
    overscroll-behavior: none;
    /* The scrollbar's room is always there: the columns keep their widths when the rows start or stop to scroll. */
    scrollbar-gutter: stable;
  }

  /* As wide as its room: the columns share it (their fr tracks), and a text that does not fit is cut. Not as wide
     as its content (max-content): one long header would then widen every column of its share, and the rows would
     scroll sideways though there is room. They do only where fixed widths (a resized column, a length) need more. */
  .data-table__grid {
    display: grid;
  }

  .data-table__header-row,
  .data-table__line,
  .data-table__row,
  .data-table__detail-row,
  .data-table__group-row,
  .data-table__edit-row,
  .data-table__empty-row {
    display: grid;
    grid-template-columns: subgrid;
    grid-column: 1 / -1;
  }

  /* The header stays while the rows scroll. No band of its own: the plain surface, opaque, so scrolled rows never
     shine through. */
  .data-table__header-row {
    position: sticky;
    top: 0;
    z-index: 3;
    background-color: var(--ui-background-color);
    color: var(--ui-muted-text-color);
    font-weight: 600;
    user-select: none;
  }

  .data-table__header-cell {
    position: relative;
    display: flex;
    align-items: center;
    min-width: 0;
    padding: 0.5em 0.75em;
    border-block-end: 1px solid var(--ui-divider-color);
    background-color: inherit;

    &[data-align='end'] {
      justify-content: flex-end;
    }

    &[data-align='center'],
    &[data-column-group] {
      justify-content: center;
    }

    &[data-sorted] {
      color: var(--ui-text-color);
    }
  }

  /* A header of one line is as high as a row: a strut without a width in each of its cells, as high as a row's
     text, or as a row's controls where the rows have some (a button: its line, its padding, its border). */
  .data-table__header-row:not([data-groups]) > .data-table__header-cell::before {
    content: '';
    height: calc(1.4 * var(--ui-font-size));
  }

  .data-table__header-row[data-controls]:not([data-groups]) > .data-table__header-cell::before {
    height: calc(2.15 * var(--ui-font-size) + 2px);
  }

  .data-table__header-text {
    font-size: var(--ui-small-font-size);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .data-table__sort-button {
    display: inline-flex;
    align-items: center;
    gap: 0.35em;
    min-width: 0;
    padding: 0;
    border: 0;
    background: none;
    color: inherit;
    font: inherit;
    font-size: var(--ui-small-font-size);
    cursor: pointer;

    & .data-table__icon {
      width: 0.9em;
      height: 0.9em;
      opacity: 0.6;
    }

    &:hover {
      color: var(--ui-text-color);
    }

    &:focus-visible {
      outline: 2px solid var(--ui-accent-color);
      outline-offset: var(--ui-focus-ring-offset);
    }
  }

  [data-sorted] > .data-table__sort-button .data-table__icon {
    opacity: 1;
  }

  /* The resize handle: a strip at the header's end edge, a line on hover and while dragged. */
  .data-table__resizer {
    position: absolute;
    inset-block: 0;
    inset-inline-end: -4px;
    z-index: 1;
    width: 9px;
    cursor: col-resize;
    touch-action: none;

    &::after {
      content: '';
      position: absolute;
      inset-block: 25%;
      inset-inline-start: 4px;
      width: 0;
      border-inline-start: 1px solid var(--ui-divider-color);
    }

    &:hover::after,
    &[data-dragging]::after {
      inset-block: 0;
      inset-inline-start: 3.5px;
      border-inline-start: 2px solid var(--ui-accent-color);
    }
  }

  /* The last header's handle ends at the table's edge: one that reaches out would make the rows scroll sideways. */
  .data-table__header-cell:last-child > .data-table__resizer {
    inset-inline-end: 0;
    width: 5px;

    &:hover::after,
    &[data-dragging]::after {
      inset-inline-start: 3px;
    }
  }

  /* A line moves as one while a row is dragged. */
  .data-table__line,
  .data-table__group-row {
    background-color: var(--ui-background-color);
  }

  [data-dragging] .data-table__line,
  [data-dragging] .data-table__group-row {
    transition: translate 0.15s;
  }

  [data-dragging] [data-drag='dragged'] {
    position: relative;
    z-index: 2;
    box-shadow: var(--ui-popup-box-shadow);
    transition: none;
  }

  .data-table__row,
  .data-table__detail-row {
    background-color: var(--ui-background-color);

    &[data-stripe] {
      background-color: var(--ui-highlight-background-color);
    }

    &[data-blocked] {
      opacity: 0.45;
    }

    /* The edited row gives its place to its form. */
    &[data-editing] {
      display: none;
    }
  }

  .data-table__row[data-selected],
  .data-table__detail-row[data-selected] {
    background-color: var(--ui-active-background-color);
  }

  &[data-selection-appearance='accent'] :is(.data-table__row, .data-table__detail-row, .data-table__card)[data-selected] {
    background-color: color-mix(in srgb, var(--ui-accent-color) 12%, var(--ui-background-color));
  }

  /* The row under the pointer, with its details: a shade darker than the stripes (which are the lightest gray), so it
     shows on a striped row too; with the accent as the selection's color, a tint of it a shade stronger than a
     selected row's. After the selection's rules: a selected row under the pointer shows it too. */
  .data-table__row:hover,
  .data-table__row:hover + .data-table__detail-row,
  .data-table__row:has(+ .data-table__detail-row:hover) {
    background-color: var(--ui-active-background-color);
  }

  &[data-selection-appearance='accent'] :is(
    .data-table__row:hover,
    .data-table__row:hover + .data-table__detail-row,
    .data-table__row:has(+ .data-table__detail-row:hover)
  ) {
    background-color: color-mix(in srgb, var(--ui-accent-color) 20%, var(--ui-background-color));
  }

  &:not([data-selection='none']) .data-table__row,
  &:not([data-selection='none']) .data-table__detail-row {
    cursor: default;
  }

  /* Where a click selects the row: its data cells and its selection cell, also a card's. Not a
     control cell, and not the details, whose text is to be read and selected. */
  &:not([data-selection='none']) .data-table__row > :not([data-control]),
  &:not([data-selection='none']) .data-table__card > :not([data-control]),
  &:not([data-selection='none']) .data-table__card-select {
    cursor: pointer;
  }

  .data-table__row:focus-visible {
    outline: 2px solid var(--ui-accent-color);
    outline-offset: -2px;
  }

  .data-table__cell {
    display: flex;
    align-items: center;
    min-width: 0;
    padding: 0.5em 0.75em;
    border-block-end: 1px solid var(--ui-divider-color);
    background-color: inherit;

    &[data-align='end'] {
      justify-content: flex-end;
      text-align: end;
    }

    &[data-align='center'] {
      justify-content: center;
      text-align: center;
    }
  }

  &[data-density='compact'] :is(.data-table__cell, .data-table__header-cell, .data-table__group-cell) {
    padding-block: 0.2em;
  }

  &[data-density='comfortable'] :is(.data-table__cell, .data-table__header-cell, .data-table__group-cell) {
    padding-block: 0.8em;
  }

  /* A touch screen: a row is as high as a finger needs (44px), whatever the density. */
  @media (pointer: coarse) {
    .data-table__cell {
      min-height: calc(2.75 * var(--ui-large-font-size));
    }
  }

  .data-table__cell-text {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  [data-wrap] > .data-table__cell-text {
    overflow-wrap: anywhere;
    white-space: normal;
  }

  /* The meta columns (handle, selection, details) stay at the start while the columns scroll sideways, the action
     column at the end. */
  [data-meta] {
    position: sticky;
    z-index: 1;
    justify-content: center;
    padding-inline: 0;
  }

  [data-actions] {
    position: sticky;
    inset-inline-end: 0;
    z-index: 1;
    justify-content: flex-end;
    padding-block: 0;
    padding-inline: 0.25em;
  }

  /* A line before a row's actions, through its details too: not in the header, not in a group's header. */
  .data-table__cell[data-actions],
  .data-table__detail-actions {
    border-inline-start: 1px solid var(--ui-divider-color);
  }

  .data-table__detail-actions {
    border-block-end: 1px solid var(--ui-divider-color);
    background-color: inherit;
  }

  .data-table__row-actions {
    display: flex;
    align-items: center;
    gap: 0.125em;
  }

  .data-table__chevron,
  .data-table__caret {
    display: inline-flex;

    & .data-table__icon {
      transition: rotate 0.15s;
    }

    &[data-expanded] .data-table__icon {
      rotate: 90deg;
    }
  }

  /* The header's toggle of all details never makes the header higher: the header is as high with it as without
     (before the first rows, a page without details), in every density. A smaller button, which takes no height. */
  .data-table__header-cell > .data-table__chevron {
    margin-block: -1em;

    & .data-table__icon-button::part(button) {
      padding-block: 0.125em;
      padding-inline: 0.25em;
    }
  }

  /* The column menu in the header row (a table whose toolbar would have nothing else): at the row's end, a smaller
     button that takes no height of its own, like the toggle of all details. */
  .data-table__header-menu {
    flex: none;
    margin-block: -1em;
    margin-inline: 0.25em -0.5em;

    & .data-table__icon-button::part(button) {
      padding-block: 0.125em;
      padding-inline: 0.25em;
    }
  }

  .data-table__header-cell:not([data-align='end']) > .data-table__header-menu {
    margin-inline-start: auto;
  }

  [data-actions] > .data-table__header-menu {
    margin-inline: 0;
  }

  .data-table__drag-handle {
    display: inline-flex;
    padding: 0.2em;
    border: 0;
    border-radius: var(--ui-border-radius);
    background: none;
    color: var(--ui-muted-text-color);
    font-size: var(--ui-font-size);
    cursor: grab;
    touch-action: none;

    &[data-inactive] {
      visibility: hidden;
    }

    &:hover {
      color: var(--ui-text-color);
    }

    &:focus-visible {
      outline: 2px solid var(--ui-accent-color);
    }
  }

  .data-table__detail-cell {
    min-width: 0;
    padding: 0.6em 0.85em 0.85em;
    font-size: var(--ui-font-size);
    border-block-end: 1px solid var(--ui-divider-color);
  }

  /* A row with details shown has no line between it and them. */
  .data-table__row:has(+ .data-table__detail-row) > .data-table__cell {
    border-block-end-color: transparent;
  }

  .data-table__group-row {
    background-color: var(--ui-highlight-background-color);
    user-select: none;

    &[data-blocked] {
      opacity: 0.45;
    }
  }

  .data-table__group-cell {
    display: flex;
    align-items: center;
    min-width: 0;
    padding: 0.35em 0.75em;
    border-block-end: 1px solid var(--ui-divider-color);
    background-color: inherit;

    &[data-select-group] {
      justify-content: flex-end;
      padding-inline: 0 0.6em;
    }
  }

  .data-table__group-toggle {
    display: inline-flex;
    align-items: center;
    gap: 0.4em;
    min-width: 0;
    padding: 0.15em 0.3em;
    border: 0;
    border-radius: var(--ui-border-radius);
    background: none;
    color: inherit;
    font: inherit;
    font-size: var(--ui-font-size);
    font-weight: 600;
    cursor: pointer;

    &:focus-visible {
      outline: 2px solid var(--ui-accent-color);
    }
  }

  .data-table__group-count {
    color: var(--ui-muted-text-color);
    font-weight: 400;
    font-variant-numeric: tabular-nums;
  }

  .data-table__empty {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.5em;
    grid-column: 1 / -1;
    padding: 2.5em 1em;
    color: var(--ui-muted-text-color);
    text-align: center;
  }

  /* "Loading…" before the loading bar shows: its room, not its text. */
  .data-table__empty-text[data-waiting] {
    visibility: hidden;
  }

  .data-table__load-error {
    color: var(--ui-danger-color);
  }

  /* The rows of the last load while the next one takes long. */
  &[data-dimmed] :is(.data-table__line, .data-table__group-row, .data-table__card) {
    opacity: 0.55;
  }

  .data-table__loading {
    position: absolute;
    inset-inline: 0;
    top: 0;
    z-index: 4;
    height: 2px;
    overflow: hidden;
  }

  .data-table__loading-bar {
    width: 40%;
    height: 100%;
    background-color: var(--ui-accent-color);
    animation: data-table-loading 1.1s ease-in-out infinite;
  }
`;

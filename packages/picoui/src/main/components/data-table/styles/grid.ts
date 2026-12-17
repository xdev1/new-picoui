export { GRID_CSS };

// The rows as a grid: the scroll area, the header row, the lines (group headers, rows, detail rows), the empty state
// and the loading bar. A row is a subgrid of the table's columns, so a row is one box (its background, its move while
// dragged) and its cells still line up.
const GRID_CSS = /* css */ `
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
    border: 1px solid var(--param-divider-color);
    border-radius: var(--param-border-radius);
    background-color: var(--param-background-color);
  }

  .data-table__scroller {
    /* The edit form is as wide as what is seen of the rows (cqi). */
    container-type: inline-size;
    flex: 1;
    min-height: 0;
    overflow: auto;
    overscroll-behavior: none;
  }

  .data-table__grid {
    display: grid;
    min-width: 100%;
    width: max-content;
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
    background-color: var(--param-background-color);
    color: var(--param-muted-text-color);
    font-weight: 600;
    user-select: none;
  }

  .data-table__header-cell {
    position: relative;
    display: flex;
    align-items: center;
    min-width: 0;
    padding: 0.5em 0.75em;
    border-block-end: 1px solid var(--param-divider-color);
    background-color: inherit;

    &[data-align='end'] {
      justify-content: flex-end;
    }

    &[data-align='center'],
    &[data-column-group] {
      justify-content: center;
    }

    &[data-sorted] {
      color: var(--param-text-color);
    }
  }

  .data-table__header-text {
    font-size: var(--param-small-font-size);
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
    font-size: var(--param-small-font-size);
    cursor: pointer;

    & .data-table__icon {
      width: 0.9em;
      height: 0.9em;
      opacity: 0.6;
    }

    &:hover {
      color: var(--param-text-color);
    }

    &:focus-visible {
      outline: 2px solid var(--param-accent-color);
      outline-offset: var(--param-focus-ring-offset);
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
      width: 1px;
      background-color: var(--param-divider-color);
    }

    &:hover::after,
    &[data-dragging]::after {
      inset-block: 0;
      width: 2px;
      inset-inline-start: 3.5px;
      background-color: var(--param-accent-color);
    }
  }

  /* A line moves as one while a row is dragged. */
  .data-table__line,
  .data-table__group-row {
    background-color: var(--param-background-color);
  }

  [data-dragging] .data-table__line,
  [data-dragging] .data-table__group-row {
    transition: translate 0.15s;
  }

  [data-dragging] [data-drag='dragged'] {
    position: relative;
    z-index: 2;
    box-shadow: var(--param-popup-box-shadow);
    transition: none;
  }

  .data-table__row,
  .data-table__detail-row {
    background-color: var(--param-background-color);

    &[data-stripe] {
      background-color: var(--param-highlight-background-color);
    }

    &[data-blocked] {
      opacity: 0.45;
    }

    /* The edited row gives its place to its form. */
    &[data-editing] {
      display: none;
    }
  }

  .data-table__row:hover,
  .data-table__row:hover + .data-table__detail-row,
  .data-table__row:has(+ .data-table__detail-row:hover) {
    background-color: var(--param-hover-background-color);
  }

  .data-table__row[data-selected],
  .data-table__detail-row[data-selected] {
    background-color: var(--param-active-background-color);
  }

  &[data-selection-appearance='accent'] :is(.data-table__row, .data-table__detail-row, .data-table__card)[data-selected] {
    background-color: color-mix(in srgb, var(--param-accent-color) 12%, var(--param-background-color));
  }

  &:not([data-selection='none']) .data-table__row,
  &:not([data-selection='none']) .data-table__detail-row {
    cursor: default;
  }

  .data-table__row:focus-visible {
    outline: 2px solid var(--param-accent-color);
    outline-offset: -2px;
  }

  .data-table__cell {
    display: flex;
    align-items: center;
    min-width: 0;
    padding: 0.5em 0.75em;
    border-block-end: 1px solid var(--param-divider-color);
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

  .data-table__drag-handle {
    display: inline-flex;
    padding: 0.2em;
    border: 0;
    border-radius: var(--param-border-radius);
    background: none;
    color: var(--param-muted-text-color);
    font-size: var(--param-font-size);
    cursor: grab;
    touch-action: none;

    &[data-inactive] {
      visibility: hidden;
    }

    &:hover {
      color: var(--param-text-color);
    }

    &:focus-visible {
      outline: 2px solid var(--param-accent-color);
    }
  }

  .data-table__detail-cell {
    min-width: 0;
    padding: 0.6em 0.85em 0.85em;
    font-size: var(--param-font-size);
    border-block-end: 1px solid var(--param-divider-color);
  }

  /* A row with details shown has no line between it and them. */
  .data-table__row:has(+ .data-table__detail-row) > .data-table__cell {
    border-block-end-color: transparent;
  }

  .data-table__group-row {
    background-color: var(--param-highlight-background-color);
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
    border-block-end: 1px solid var(--param-divider-color);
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
    border-radius: var(--param-border-radius);
    background: none;
    color: inherit;
    font: inherit;
    font-size: var(--param-font-size);
    font-weight: 600;
    cursor: pointer;

    &:focus-visible {
      outline: 2px solid var(--param-accent-color);
    }
  }

  .data-table__group-count {
    color: var(--param-muted-text-color);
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
    color: var(--param-muted-text-color);
    text-align: center;
  }

  .data-table__load-error {
    color: var(--param-danger-color);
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
    background-color: var(--param-accent-color);
    animation: data-table-loading 1.1s ease-in-out infinite;
  }
`;

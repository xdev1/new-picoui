export { baseCss };

// The root, the toolbar (the heading, the bar, the selection bar, the pills) and what the parts share (buttons,
// dividers, badges, the tooltip). The selectors are nested in the root's (see `stylesheet.ts`).
const baseCss = /* css */ `
  & {
    position: relative;
    display: flex;
    flex-direction: column;
    min-height: 0;
    max-height: 100%;
    color: var(--ui-text-color);
    font-family: var(--ui-font-family);
    font-size: var(--ui-large-font-size);
    line-height: 1.4;
  }

  /* While the filters or a row's form are open, what is behind them is gray. */
  & > .data-table__heading,
  & > .data-table__toolbar,
  & > .data-table__stack > .data-table__table-area {
    transition: filter 250ms ease-out;
  }

  &:is([data-drawer-open], [data-editing]) > .data-table__heading,
  &:is([data-drawer-open], [data-editing]) > .data-table__toolbar,
  &:is([data-drawer-open], [data-editing]) > .data-table__stack > .data-table__table-area {
    filter: grayscale(1) opacity(0.6);
  }

  @media (prefers-reduced-motion: reduce) {
    & > .data-table__heading,
    & > .data-table__toolbar,
    & > .data-table__stack > .data-table__table-area {
      transition: none;
    }
  }

  /* The place of the filters' dialog: no box, the dialog is in the top layer. */
  & > .data-table__dialogs {
    display: contents;
  }

  /* The texts, and the app's content. What is around them (cells, rows, bars) has its sizes in the table's em. */
  & slot,
  .data-table__cell-text,
  .data-table__edit-label,
  .data-table__empty-text,
  .data-table__load-error {
    font-size: var(--ui-font-size);
  }

  /* A select editor is required only to have no clear button: no mark beside its label. */
  .data-table__editor--select::part(required-mark) {
    display: none;
  }

  /* The label of a field that is named but shows none (the search box), and the text of a row's checkbox: for
     assistive technology only. */
  .data-table__unlabeled::part(label),
  .data-table__check::part(text) {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  .data-table__check {
    display: inline-flex;
  }

  .data-table__check::part(label) {
    display: flex;
    column-gap: 0;
  }

  .data-table__spacer {
    flex: 1;
  }

  .data-table__divider {
    flex: none;
    align-self: center;
    width: 0;
    height: 1.1em;
    border-inline-start: 1px solid var(--ui-divider-color);
  }

  .data-table__badge {
    min-width: 1.5em;
    padding: 0 0.4em;
    border-radius: 1em;
    background-color: var(--ui-accent-color);
    color: var(--ui-accent-text-color);
    font-size: var(--ui-small-font-size);
    font-variant-numeric: tabular-nums;
    text-align: center;
  }

  .data-table__error {
    color: var(--ui-danger-color);
    font-size: var(--ui-small-font-size);
  }

  /* An icon-only button of the table: square. */
  .data-table__icon-button::part(base),
  .data-table__action[data-icon-only]::part(base) {
    padding-inline: 0.5em;
  }

  /* A link action in the toolbar keeps the link button's look, with more room beside it: its focus ring lies
     outside its box (the button's padding that a negative margin takes back, and the ring's gap), so with the
     bar's gap alone the rings of two of them would overlap. */
  .data-table__toolbar .data-table__action[variant='link'] {
    margin-inline: 0.375em;
  }

  /* Subtle buttons side by side in the toolbar are one group: only 1px between them, in place of the bar's gap. */
  .data-table__bar [variant='subtle'] + [variant='subtle'] {
    margin-inline-start: calc(1px - 0.5em);
  }

  [data-busy] .data-table__icon {
    animation: data-table-spin 0.9s linear infinite;
  }

  .data-table__action-label {
    white-space: nowrap;
  }

  .data-table__toolbar {
    container: data-table-toolbar / inline-size;
    display: flex;
    flex-direction: column;
    gap: 0.5em;
    padding-block-end: 0.5em;

    &:empty {
      display: none;
    }
  }

  .data-table__heading {
    margin-block-end: 0.5em;
  }

  .data-table__title {
    display: flex;
    align-items: baseline;
    gap: 0.5em;
    font-size: var(--ui-large-font-size);
    font-weight: 600;
  }

  .data-table__title-total,
  .data-table__subtitle {
    color: var(--ui-muted-text-color);
    font-size: var(--ui-font-size);
    font-weight: 400;
  }

  .data-table__bar {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 0.5em;
    min-height: 2.25em;
    user-select: none;

    /* The selection bar fades in, in the bar's place. */
    &[data-mode='selection'] {
      animation: data-table-fade-in 0.15s;
    }
  }

  .data-table__bar-group {
    display: flex;
    align-items: center;
    gap: 0.5em;
    min-width: 0;

    &[inert] {
      opacity: 0.5;
    }
  }

  .data-table__search {
    flex: 1;
    min-width: 6em;
    max-width: 18em;
  }

  /* A narrow table (a phone): the search over the bar's whole width. */
  @container data-table-toolbar (width < 36em) {
    .data-table__bar-group:has(> .data-table__search) {
      flex: 1 1 100%;
    }

    .data-table__search {
      max-width: none;
    }
  }

  .data-table__search-icon {
    display: inline-flex;
    padding-inline-start: 0.5em;
    color: var(--ui-muted-text-color);
  }

  .data-table__filter-button-group {
    display: inline-flex;
    align-items: center;
  }

  .data-table__filter-button[data-active] .data-table__icon {
    color: var(--ui-accent-color);
  }

  .data-table__selection-pill {
    display: inline-flex;
    align-items: center;
    gap: 0.4em;
    padding: 0.25em 0.75em;
    border: 0;
    border-radius: 1em;
    /* Gray, whatever the accent: a shade darker than a filter's pill, under the pointer darker again. */
    background-color: var(--ui-active-background-color);
    color: inherit;
    font: inherit;
    font-size: var(--ui-font-size);
    font-variant-numeric: tabular-nums;
    cursor: pointer;

    &:hover {
      background-color: color-mix(in srgb, var(--ui-text-color) 8%, var(--ui-active-background-color));
    }

    &:focus-visible {
      outline: 2px solid var(--ui-accent-color);
      outline-offset: var(--ui-focus-ring-offset);
    }
  }

  .data-table__pills {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.4em;

    &[inert] {
      opacity: 0.5;
    }
  }

  .data-table__pill {
    display: inline-flex;
    align-items: stretch;
    max-width: 100%;
    /* Gray, no frame: its texts in the text color; under the pointer a shade darker. */
    border: 0;
    border-radius: 1em;
    background: var(--ui-hover-background-color);
    color: var(--ui-text-color);
    font-size: var(--ui-small-font-size);
  }

  .data-table__pill-main,
  .data-table__pill-remove {
    display: inline-flex;
    align-items: center;
    gap: 0.3em;
    min-width: 0;
    border: 0;
    background: none;
    color: inherit;
    font: inherit;
  }

  .data-table__pill-main {
    padding: 0.15em 0.2em 0.15em 0.7em;
    border-radius: 1em 0 0 1em;
  }

  .data-table__pill-remove {
    padding: 0 0.5em 0 0.3em;
    border-radius: 0 1em 1em 0;
  }

  button.data-table__pill-main,
  .data-table__pill-remove {
    cursor: pointer;

    &:hover {
      background-color: var(--ui-active-background-color);
      color: var(--ui-text-color);
    }

    &:focus-visible {
      outline: 2px solid var(--ui-accent-color);
      outline-offset: var(--ui-focus-ring-offset);
    }
  }

  .data-table__pill-label {
    white-space: nowrap;
  }

  .data-table__pill-value {
    display: inline-flex;
    gap: 0.15em;
    min-width: 0;
    font-weight: 600;

    & [data-boxed] {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
  }

  .data-table__pill-more {
    opacity: 0.6;
  }

  /* The table's tooltip: one for all its controls, placed by script. */
  .data-table__tooltip {
    position: fixed;
    inset: auto;
    margin: 0;
    padding: 0.25em 0.6em;
    border: 0;
    border-radius: var(--ui-border-radius);
    background-color: var(--ui-text-color);
    color: var(--ui-background-color);
    font-size: var(--ui-small-font-size);
    white-space: nowrap;
    pointer-events: none;
  }

  .data-table__live-region {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
  }
`;

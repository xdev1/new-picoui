export { panelsCss };

// What is not the grid: the footer with the pager, the rows as cards, the filter drawer and the edit form.
const panelsCss = /* css */ `
  .data-table__footer {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 0.75em;
    /* A little more room between the table and the footer. */
    padding: 0.75em 0.5em 0.5em;
    color: var(--ui-muted-text-color);
    font-variant-numeric: tabular-nums;
    user-select: none;

    &[data-blocked] {
      opacity: 0.45;
    }
  }

  /* Compact: a flatter footer. */
  &[data-density='compact'] .data-table__footer {
    padding: 0.5em 0.5em 0.25em;
  }

  /* The pagination fills the footer: its range at the start, its pages and the page size at the end. */
  .data-table__footer > .data-table__pagination {
    flex: 1;
  }

  .data-table__cards {
    display: flex;
    flex-direction: column;
  }

  .data-table__card {
    display: grid;
    grid-template-columns: max-content minmax(0, 1fr);
    gap: 0.25em 0.75em;
    padding: 0.6em 0.75em;
    border-block-end: 1px solid var(--ui-divider-color);

    &[data-blocked] {
      opacity: 0.45;
    }

    &[data-selected] {
      background-color: var(--ui-active-background-color);
    }

    &:focus-visible {
      outline: 2px solid var(--ui-accent-color);
      outline-offset: -2px;
    }
  }

  .data-table__card-bar,
  .data-table__card-detail {
    grid-column: 1 / -1;
  }

  .data-table__card-bar,
  .data-table__card-group {
    display: flex;
    align-items: center;
    gap: 0.5em;
  }

  .data-table__card-bar[data-actions-only] {
    justify-content: flex-end;
  }

  /* A card has the room below it: a text is shown whole. */
  .data-table__card-value > .data-table__cell-text {
    overflow-wrap: anywhere;
    white-space: normal;
  }

  .data-table__card-select {
    display: inline-flex;
    padding: 0.25em;
  }

  .data-table__card-label {
    color: var(--ui-muted-text-color);
    font-size: var(--ui-small-font-size);
    line-height: 1.6;
  }

  .data-table__card-value {
    font-size: var(--ui-font-size);
    min-width: 0;
  }

  .data-table__card-detail {
    padding-block-start: 0.4em;
    font-size: var(--ui-font-size);
  }

  /* A card as an entry of a list (a column names its place in it): the selection and the details' toggle, the texts,
     the actions; the row's details below all three. */
  .data-table__card[data-list] {
    grid-template-columns: auto minmax(0, 1fr) auto;
    align-items: start;
    column-gap: 0.5em;
  }

  .data-table__card-lead {
    display: flex;
    grid-column: 1;
    align-items: center;
    gap: 0.25em;
  }

  .data-table__card-main {
    display: flex;
    grid-column: 2;
    flex-direction: column;
    gap: 0.15em;
    min-width: 0;
    /* In line with the checkbox and the ⋯ beside it. */
    padding-block: 0.2em;
  }

  .data-table__card-end {
    grid-column: 3;
  }

  .data-table__card-title {
    font-size: var(--ui-font-size);
    font-weight: 600;
  }

  .data-table__card-text {
    color: var(--ui-muted-text-color);
    font-size: var(--ui-font-size);
  }

  .data-table__card-title > .data-table__cell-text,
  .data-table__card-text > .data-table__cell-text {
    overflow-wrap: anywhere;
    white-space: normal;
  }

  .data-table__card-text > .data-table__cell-text {
    display: -webkit-box;
    overflow: hidden;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
    line-clamp: 2;
  }

  .data-table__card-details {
    display: flex;
    flex-wrap: wrap;
    color: var(--ui-muted-text-color);
    font-size: var(--ui-small-font-size);
  }

  .data-table__card-detail-item {
    display: inline-flex;
    min-width: 0;

    & + &::before {
      margin-inline: 0.4em;
      content: '·';
    }
  }

  .data-table__card-fields {
    display: grid;
    grid-template-columns: max-content minmax(0, 1fr);
    gap: 0.25em 0.75em;
    margin-block-start: 0.25em;
  }

  .data-table__card-group {
    padding: 0.35em 0.75em;
    border-block-end: 1px solid var(--ui-divider-color);
    background-color: var(--ui-highlight-background-color);

    & .data-table__row-actions {
      margin-inline-start: auto;
    }
  }

  /* The filter drawer: over the table, at its end edge and as high as it (the element sets how far it reaches up over
     the toolbar). Part of the table, not a popup: only a line on its start side, with a soft shadow there. The header
     at the top, then the filters; only the filters scroll. */
  .data-table__drawer {
    position: absolute;
    inset-block: 0 2px;
    inset-inline-end: 0;
    z-index: 5;
    display: flex;
    flex-direction: column;
    box-sizing: border-box;
    width: min(28em, 100%);
    /* Its width decides between one and two columns of filters. */
    container: data-table-drawer / inline-size;
    border-inline-start: 1px solid var(--ui-divider-color);
    background-color: var(--ui-background-color);
    /* The negative spread keeps the shadow off the top and the bottom. */
    box-shadow: -12px 0 16px -12px var(--ui-divider-color);
    /* It opens from the end edge: uncovered by a clip (a translate would reach past the table), which leaves room for
       the shadow on the start side only. */
    clip-path: inset(0 0 0 -3em);
    transition: clip-path 250ms ease-out, opacity 250ms ease-out;

    @starting-style {
      clip-path: inset(0 0 0 100%);
      opacity: 0;
    }

    /* Two columns of filters, when one would scroll: wider. */
    &[data-two-columns] {
      width: min(52em, 100%);
    }

    /* After closing: the opening played back, then it is removed. */
    &[data-closing] {
      clip-path: inset(0 0 0 100%);
      opacity: 0;
    }

    &:dir(rtl) {
      box-shadow: 12px 0 16px -12px var(--ui-divider-color);
      clip-path: inset(0 -3em 0 0);

      &[data-closing] {
        clip-path: inset(0 100% 0 0);
      }
    }
  }

  .data-table__drawer-header,
  .data-table__drawer-footer,
  .data-table__save-form {
    display: flex;
    align-items: center;
    gap: 0.25em;
  }

  /* Exactly the row of the toolbar's bar, which it covers: its buttons on the line of the toolbar's actions. */
  .data-table__drawer-header {
    flex: none;
    box-sizing: border-box;
    min-height: 2.25em;
    padding-inline: 1.5em 1em;
  }

  /* Like the label of the filter button: its size and weight. */
  .data-table__drawer-title {
    display: flex;
    flex: 1 1 auto;
    align-items: center;
    gap: 0.45em;
    min-width: 0;
    font-size: var(--ui-font-size);
    white-space: nowrap;

    &[data-active] > .data-table__icon {
      color: var(--ui-accent-color);
    }
  }

  .data-table__apply {
    margin-inline: 0.25em;
  }

  /* The filters: the labels (a column as wide as the widest one, right aligned) and the controls. */
  .data-table__drawer-body {
    display: grid;
    flex: 0 1 auto;
    grid-template-columns: minmax(0, max-content) minmax(0, 1fr);
    align-content: start;
    gap: 0.5em 0.75em;
    min-height: 0;
    padding: 1em 1em 1em 1.5em;
    overflow-y: auto;
    overscroll-behavior: none;
  }

  .data-table__filter {
    display: contents;
  }

  .data-table__filter-label {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    min-height: 2.3em;
    overflow: hidden;
    font-size: var(--ui-font-size);
    text-align: end;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  /* Beside its label: the filter is set in the draft. */
  .data-table__filter-dot {
    flex: none;
    width: 6px;
    height: 6px;
    margin-inline-start: 0.3em;
    border-radius: 50%;
    background-color: var(--ui-accent-color);
    visibility: hidden;

    &[data-set] {
      visibility: visible;
    }
  }

  /* The controls fill their column: the built-in ones and an app's own. */
  .data-table__filter-cell {
    display: flex;
    flex-direction: column;
    justify-content: center;
    min-width: 0;

    & > * {
      min-width: 0;
    }
  }

  /* Two columns (one in a drawer narrower than 40em, e.g. in a narrow table): each a pair of grid columns that lines
     up its own labels. The filters run down the first column, then the second: every label and control has its grid
     column, and the dense flow puts each into the first free row of it. */
  @container data-table-drawer (width >= 40em) {
    .data-table__drawer[data-two-columns] .data-table__drawer-body {
      grid-template-columns: repeat(2, minmax(0, max-content) minmax(0, 1fr));
      grid-auto-flow: row dense;
    }

    .data-table__filter[data-column='1'] > .data-table__filter-label {
      grid-column: 1;
    }

    .data-table__filter[data-column='1'] > .data-table__filter-cell {
      grid-column: 2;
    }

    /* More room between the two columns than between a label and its control. */
    .data-table__filter[data-column='2'] > .data-table__filter-label {
      grid-column: 3;
      margin-inline-start: 1em;
    }

    .data-table__filter[data-column='2'] > .data-table__filter-cell {
      grid-column: 4;
    }
  }

  .data-table__filter-control,
  .data-table__editor,
  .data-table__save-name {
    display: block;
    min-width: 0;
  }

  .data-table__edit-field {
    display: flex;
    flex-direction: column;
    gap: 0.25em;
    min-width: 0;
  }

  /* The label of an app's own editor, like a field's own. */
  .data-table__edit-label {
    font-weight: 600;
  }

  .data-table__filter-range {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
    align-items: center;
    gap: 0.25em 0.4em;
  }

  /* How a text filter matches, in the field's slot \`start\`: a subtle select, as high as the frame, a line between
     it and the text. */
  .data-table__match-select {
    align-self: stretch;
    border-inline-end: 1px solid var(--ui-divider-color);
    color: var(--ui-muted-text-color);
  }

  /* The saved filters: the bottom row of the drawer, below the filters (only they scroll): their menu at the start,
     "Save as…" at the end; or the name field with Cancel and Save. */
  .data-table__drawer-footer {
    flex: none;
    flex-wrap: wrap;
    margin-block-start: auto;
    padding: 0.25em 1em 0.75em 1.5em;
  }

  /* The filters as the content of a dialog (\`filter-dialog.tsx\`): the dialog has the padding and scrolls. As high as
     the room the dialog gives (a drawer: down to its buttons), the saved filters at its bottom. */
  &[data-filter-dialog] {
    box-sizing: border-box;
    min-height: 100%;
    max-height: none;

    & > .data-table__drawer-body {
      flex: none;
      padding: 0;
      overflow: visible;
    }

    & > .data-table__drawer-footer {
      margin-block-start: auto;
      padding: 0.75em 0 0;
    }
  }

  /* The icon of that dialog, in the dialog's size for icons: the filter button's, in the accent while filters are
     set. */
  &[data-filter-dialog-icon] {
    display: flex;
    font-size: inherit;

    &[data-active] > .data-table__icon {
      color: var(--ui-accent-color);
    }
  }

  /* The title of that dialog, in the dialog's own look for titles, with the number of filters set after it. */
  &[data-filter-dialog-title] {
    flex-direction: row;
    align-items: center;
    gap: 0.5em;
    color: inherit;
    font-size: inherit;
    line-height: inherit;

    & > .data-table__badge {
      font-weight: normal;
    }
  }

  /* The header's actions of that dialog: Clear and Reset, in a row. */
  &[data-filter-dialog-actions] {
    flex-direction: row;
    align-items: center;
    gap: 0.25em;
  }

  .data-table__save-form {
    flex: 1;
    flex-wrap: wrap;
  }

  .data-table__save-name {
    flex: 1;
    min-width: 8em;
  }

  /* The form of a row lies over the toolbar and the rows, from right below the title and the subtitle; nothing
     moves. */
  .data-table__form-place {
    position: relative;
    z-index: 5;
    height: 0;

    &[data-sticky] {
      position: sticky;
      inset-block-start: 0;
    }
  }

  /* As wide as the table. */
  .data-table__form {
    position: absolute;
    inset-block-start: 0;
    inset-inline: 0;
    display: flex;
    flex-direction: column;
    gap: 0.75em;
    padding: 0.55em 0.75em 0.95em;
    border: 1px solid var(--ui-divider-color);
    border-radius: var(--ui-border-radius);
    background-color: var(--ui-background-color);
    box-shadow: var(--ui-popup-box-shadow);
    animation: data-table-fade-in 0.15s;
  }

  .data-table__edit-fields {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 14em), 1fr));
    gap: 0.75em;
  }

  /* The headline, at the start of the line of the buttons. */
  .data-table__edit-title {
    margin-inline-end: auto;
    font-size: var(--ui-large-font-size);
    font-weight: 600;
  }

  .data-table__edit-header {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 0.5em;
  }

  @media (prefers-reduced-motion: reduce) {
    .data-table__page[data-pending]::after,
    .data-table__form,
    .data-table__bar[data-mode='selection'] {
      animation: none;
    }

    .data-table__drawer,
    .data-table__table-area,
    .data-table__icon,
    [data-dragging] .data-table__line,
    [data-dragging] .data-table__group-row {
      transition: none;
    }
  }
`;

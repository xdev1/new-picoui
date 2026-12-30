export { addKitStyles };

const ATTRIBUTE = 'data-app-kit-styles';

const kitCss = /* css */ `
  /* The kit's own parts, on the design language's tokens: the table's wrapper, a record's page, the forms. */

  /* The page of the app's router, below its frame's header. */
  .app-kit__page {
    display: flex;
    flex-direction: column;
    gap: 1rem;
    min-height: 0;
    padding-block-end: 1rem;
    overflow: auto;
    overscroll-behavior: none;
  }

  /* A page with a table: every element down to the table takes the rest of the height, so only the table's rows scroll,
     and its footer is at the bottom. A page without one scrolls as a whole. */
  .app-kit__page :has(.app-kit__table) {
    display: flex;
    flex: 1 1 auto;
    flex-direction: column;
    min-height: 0;
  }

  .app-kit__page .app-kit__table > * {
    flex: 1 1 auto;
    min-height: 0;
  }

  /* Around every table, without a box of its own. */
  .app-kit__table {
    display: contents;
  }

  /* A list in a drawer: as high as the drawer's room, so its footer is at the bottom. */
  .app-kit__drawer {
    display: flex;
    flex-direction: column;
    height: calc(100dvh - 11rem);

    .app-kit__table > * {
      flex: 1 1 auto;
      min-height: 0;
    }
  }

  /* An icon of the app's: its CSS image as a mask in the text's color. */
  .app-kit__icon {
    display: inline-block;
    flex: none;
    width: 1.125em;
    height: 1.125em;
    background: currentColor;
    mask: center / contain no-repeat;

    &[data-fill] {
      display: block;
      width: 100%;
      height: 100%;
    }
  }

  .app-kit__record-subtitle {
    margin: -0.75rem 0 0;
    color: var(--ui-muted-text-color);
  }

  .app-kit__record-panel {
    padding-top: 1rem;
  }

  /* The tabs' panels are blocks in their shadow root: a panel with a table takes their height itself. */
  .app-kit__record-panel:has(.app-kit__table) {
    box-sizing: border-box;
    height: 100%;
  }

  .app-kit__record-fields {
    max-inline-size: 820px;
  }

  /* A record's form: its head stays while the content scrolls. */
  .app-kit__entity-form {
    display: flex;
    flex-direction: column;
    gap: 1rem;
  }

  .app-kit__entity-head {
    position: sticky;
    top: 0;
    z-index: 1;
    padding-block-end: 0.5rem;
    background: var(--ui-background-color);
  }

  /* A form in the content of another one (an entry of a list): only the page's head stays. */
  .app-kit__entity-content .app-kit__entity-form {
    gap: 0.25rem;
  }

  .app-kit__entity-content .app-kit__entity-head {
    position: static;

    &::part(heading) {
      font-size: var(--ui-large-font-size);
    }
  }

  /* On a page; in a dialog, where it has no head, the form is as wide as the dialog. */
  .app-kit__entity-head ~ .app-kit__entity-content .app-kit__entity-fields:not(:has(.app-kit__table)) {
    max-inline-size: 820px;
  }

  /* The sections, below the fields before them: as far as within one layout. */
  .app-kit__entity-fields + .app-kit__entity-fields {
    margin-block-start: 1rem;
  }

  /* An entity's first records in a card: an entry has its start, its title above its subtitle, its end. */
  .app-kit__card,
  .app-kit__card-list {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    margin: 0;
    padding: 0;
    font-size: var(--ui-font-size);
    list-style: none;
  }

  .app-kit__card-entry {
    display: flex;
    gap: 0.75rem;
    align-items: center;
  }

  .app-kit__card-text {
    flex: 1;
    min-width: 0;
  }

  /* One line, cut with an ellipsis. */
  .app-kit__card-line {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .app-kit__card-note {
    margin: 0;
    color: var(--ui-muted-text-color);
  }

  /* A record in a view of the app's own: its fields or its form, and the buttons below. */
  .app-kit__record {
    display: flex;
    flex-direction: column;
    gap: 1rem;
    max-inline-size: 820px;

    /* Room for two columns of sections. */
    &:has(.app-kit__beside) {
      max-inline-size: 1240px;
    }

    .app-kit__record-fields {
      max-inline-size: none;
    }
  }

  /* One grid of a record's fields; how many are side by side in it goes by its own width. */
  .app-kit__record-part {
    container: app-kit-form / inline-size;
    min-width: 0;
  }

  /* Sections side by side, where there is room; else below each other. */
  .app-kit__beside {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(18rem, 100%), 1fr));
    gap: 1rem 2.5rem;
    align-items: start;
  }

  /* What is in a tab among a record's or a form's fields. */
  .app-kit__tab {
    display: flex;
    flex-direction: column;
    gap: 1rem;
  }

  .app-kit__record-buttons {
    padding-top: 0.5rem;
  }

  /* The fields of its form, in the columns of the layout around them. */
  .app-kit__record-form {
    display: contents;
  }

  /* A section's heading among the values, like picoui's form section's. */
  .app-kit__record-heading {
    margin-block-start: 1rem;
    padding-block-end: 0.125rem;
    border-block-end: 1px solid var(--ui-divider-color);

    &::part(label) {
      display: none;
    }

    &::part(value) {
      grid-column: 1 / -1;
    }

    > * {
      color: color-mix(in srgb, var(--ui-muted-text-color) 75%, var(--ui-text-color));
      font-size: calc(0.93 * var(--ui-font-size));
      font-weight: normal;
    }
  }

  /* A field in a row, in the columns of the layout around it. */
  .app-kit__record-cell {
    display: grid;
    grid-column: 1 / -1;
    grid-template-columns: subgrid;
  }

  /* Rows: a pair of columns, a label's and a value's, for each field side by side; where there is no room, the
     fields are below each other. */
  @container app-kit-form (width >= 36rem) {
    .app-kit__record-layout:is([data-columns='2'], [data-columns='3']),
    .app-kit__record-fields:is([data-columns='2'], [data-columns='3'])::part(list) {
      grid-template-columns: repeat(2, max-content minmax(0, 1fr));
      align-items: baseline;
    }

    :is([data-columns='2'], [data-columns='3']) {
      & [data-place='first'] {
        grid-column: 1 / span 2;
      }

      & [data-place='next'] {
        grid-column: auto / span 2;
      }

      & [data-place='whole']::part(value),
      & .app-kit__record-buttons::part(value),
      & [data-place='whole'] > .app-kit__record-value-body,
      & .app-kit__form-files-body {
        grid-column: 2 / -1;
      }
    }
  }

  @container app-kit-form (width >= 50rem) {
    .app-kit__record-layout[data-columns='3'],
    .app-kit__record-fields[data-columns='3']::part(list) {
      grid-template-columns: repeat(3, max-content minmax(0, 1fr));
    }
  }

  /* A value between them: its label and itself in the same columns, below each other where there is only one. */
  .app-kit__record-value {
    display: grid;
    grid-column: 1 / -1;
    grid-template-columns: subgrid;
    row-gap: 0.25rem;
    align-items: baseline;
    font-size: var(--ui-font-size);
  }

  .app-kit__record-value-label,
  .app-kit__form-files-label {
    font-weight: 600;
  }

  /* Beside what they name, the labels are at the end of their column, like the fields'. */
  :is(.app-kit__record-layout, .app-kit__entity-fields):state(aside)
    :is(.app-kit__record-value-label, .app-kit__form-files-label) {
    text-align: end;
  }

  .app-kit__form-row {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(12rem, 1fr));
    gap: 1rem;
  }

  /* A field's files: its label and what it has in the columns of the layout around it, below each other without. */
  .app-kit__form-files {
    display: grid;
    grid-column: 1 / -1;
    grid-template-columns: subgrid;
    row-gap: 0.25rem;
    font-size: var(--ui-font-size);
  }

  .app-kit__form-files-body {
    display: grid;
    gap: 0.5rem;
    min-width: 0;
  }

  .app-kit__form-files-help {
    color: var(--ui-muted-text-color);
  }

  .app-kit__form-files-kept {
    margin: 0;
    padding: 0;
    list-style: none;

    li {
      display: flex;
      gap: 0.5rem;
      align-items: center;
    }
  }

  /* The items of a list: a line each, their labels above the first one; in a narrow place, and where an item needs the
     room, its fields below each other. */
  .app-kit__form-items {
    grid-column: 1 / -1;
    min-width: 0;
  }

  /* The form with a list says how wide the list is, not the list: Chromium lays out nothing in a container among the
     children of a display: contents once an element comes before it (a field that is asked for now). */
  .app-kit__form:has(.app-kit__form-items) {
    container: app-kit-form / inline-size;
  }

  .app-kit__form-items > * + * {
    margin-block-start: 0.5rem;
  }

  .app-kit__form-item {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 0.5rem;
    align-items: end;

    &:not([data-line]) {
      align-items: start;
      padding-block-end: 1rem;
      border-block-end: 1px solid var(--ui-divider-color);
    }
  }

  .app-kit__form-item-fields {
    display: grid;
    gap: 0.75rem;
  }

  @container app-kit-form (width >= 30rem) {
    .app-kit__form-item[data-line] .app-kit__form-item-fields {
      grid-auto-columns: minmax(0, 1fr);
      grid-auto-flow: column;
      align-items: end;
    }

    /* Out of sight only: it names the field. */
    .app-kit__form-item[data-line] + .app-kit__form-item[data-line] ::part(label) {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip-path: inset(50%);
      white-space: nowrap;
    }
  }

  @container app-kit-form (width < 30rem) {
    .app-kit__form-item[data-line] {
      padding-block-end: 1rem;
      border-block-end: 1px solid var(--ui-divider-color);
    }
  }

  .app-kit__form-message {
    color: var(--ui-danger-color);
    font-size: var(--ui-font-size);
  }

  /* An icon of the app's that picoui draws: an image, or what its framework renders. */
  .app-kit__own-icon {
    display: inline-block;
    flex: none;
    width: 1.125em;
    height: 1.125em;

    &[data-fill] {
      display: block;
      width: 100%;
      height: 100%;
    }

    > svg {
      display: block;
      width: 100%;
      height: 100%;
    }
  }
`;

/**
 * The styles of the kit's own parts, once per document (or shadow root) an app is in. Before all
 * others there, so the app's own win.
 */
function addKitStyles(root: Document | ShadowRoot): void {
  const place = root instanceof Document ? root.head : root;

  if (place.querySelector(`style[${ATTRIBUTE}]`) === null) {
    const style = document.createElement('style');

    style.setAttribute(ATTRIBUTE, '');
    style.textContent = kitCss;
    place.prepend(style);
  }
}

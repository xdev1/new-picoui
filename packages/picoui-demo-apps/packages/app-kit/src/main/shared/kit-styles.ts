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

  .app-kit__record-panel {
    padding-top: 1rem;
  }

  /* The tabs' panels are blocks in their shadow root: a panel with a table takes their height itself. */
  .app-kit__record-panel:has(.app-kit__table) {
    box-sizing: border-box;
    height: 100%;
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
  .app-kit__entity-fields:state(aside)
    :is(.app-kit__record-value-label, .app-kit__form-files-label) {
    text-align: end;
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

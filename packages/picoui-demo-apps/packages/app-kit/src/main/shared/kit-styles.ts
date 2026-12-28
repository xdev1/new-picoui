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

  .app-kit__form-row {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(12rem, 1fr));
    gap: 1rem;
  }

  /* An icon of the app's that picoui draws: an image, or what its framework renders. */
  .app-kit__own-icon {
    width: 1.125em;
    height: 1.125em;

    &[data-fill] {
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

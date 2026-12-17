import { DEFAULT_LOGO_CSS } from './logo.js';

export { SCREEN_CSS };

// A screen with a card (the status view's `screen` layout): the screen fills its container (at least its height), the
// card (with the hint below it, `.column`) a bit above the middle, like the dialogs: three rows, the free space split
// 40/60 above and below it. In the card, the brand (the logo, the app's name, a line below it), the content, the footer
// below a line. The placeholders are the package's theme's.
const SCREEN_CSS = /* css */ `
  .screen {
    display: grid;
    grid-template-rows: minmax(2em, 2fr) auto minmax(1em, 3fr);
    justify-items: center;
    box-sizing: border-box;
    min-height: 100%;
    padding: env(safe-area-inset-top) max(1em, env(safe-area-inset-right)) env(safe-area-inset-bottom)
      max(1em, env(safe-area-inset-left));
    background: var(--param-highlight-background-color);
  }

  .screen > .column {
    display: grid;
    grid-row: 2;
    justify-items: center;
    gap: 1em;
  }

  .screen .card {
    display: flex;
    flex-direction: column;
    gap: 1em;
    box-sizing: border-box;
    width: min(27.5em, calc(100vw - 2em));
    padding: 2em;
    border: 1px solid var(--param-divider-color);
    border-radius: var(--param-popup-border-radius);
    background: var(--param-background-color);
    box-shadow: 0 1px 3px light-dark(rgb(0 0 0 / 10%), rgb(0 0 0 / 45%));
  }

  .brand {
    display: flex;
    align-items: center;
    gap: 0.625em;
  }

  .brand[hidden],
  .footer[hidden] {
    display: none;
  }

  .logo {
    display: grid;
    flex: none;
    place-items: center;
    width: 2em;
    height: 2em;
    color: var(--param-accent-color);
  }

  ::slotted([slot='logo']),
  .default-logo {
    width: 1.75em;
    height: 1.75em;
  }
${DEFAULT_LOGO_CSS}
  /* The app's name is the small line on top; the view's heading leads. */
  .title {
    margin: 0;
    font-size: var(--param-large-font-size);
    font-weight: 600;
    line-height: 1.2;
  }

  .subtitle {
    margin: 0.15em 0 0;
    color: var(--param-muted-text-color);
    font-size: var(--param-small-font-size);
  }

  .subtitle:empty {
    display: none;
  }

  /* Below a line: e.g. the way to another view, centered. */
  .footer {
    padding-top: 1.15em;
    font-size: var(--param-font-size);
    border-top: 1px solid var(--param-divider-color);
    text-align: center;
  }

  ::slotted([slot='hint']) {
    color: var(--param-muted-text-color);
    font-size: var(--param-small-font-size);
    text-align: center;
  }

  /* Short (a phone in landscape, a small window): less room above and inside the card. */
  @media (max-height: 40em) {
    .screen {
      grid-template-rows: minmax(1em, 2fr) auto minmax(1em, 3fr);
    }

    .screen .card {
      padding: 1.5em;
    }
  }

  /* Narrow (a phone): the card is the whole screen, edge to edge, from the top, without its frame. */
  @media (max-width: 30em) {
    .screen {
      grid-template-columns: minmax(0, 1fr);
      grid-template-rows: auto;
      align-content: start;
      justify-items: stretch;
      padding-top: 0;
      padding-inline: 0;
      background: var(--param-background-color);
    }

    .screen > .column {
      grid-row: auto;
      justify-items: stretch;
      gap: 0;
    }

    .screen .card {
      width: 100%;
      padding: 2em max(1.5em, env(safe-area-inset-left)) 1.5em;
      border: 0;
      border-radius: 0;
      box-shadow: none;
    }

    ::slotted([slot='hint']) {
      padding: 0 2em 1.35em;
    }
  }
`;

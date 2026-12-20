import type { UiTheme } from '../../index.js';
import { themedStyleSheet } from '../shared/stylesheet.js';
import { ICON_CSS } from './icons.js';
import { BASE_CSS } from './styles/base.js';
import { GRID_CSS } from './styles/grid.js';
import { PANELS_CSS } from './styles/panels.js';

export { adoptTableStyleSheet };

// The keyframes, the same for every theme (their names carry the block).
const KEYFRAMES_CSS = /* css */ `
  @keyframes data-table-spin {
    to {
      rotate: 360deg;
    }
  }

  @keyframes data-table-fade-in {
    from {
      opacity: 0;
    }
  }

  @keyframes data-table-loading {
    from {
      translate: -100% 0;
    }

    to {
      translate: 250% 0;
    }
  }
`;

// The table's stylesheet into its shadow root, the one of the theme: every rule nested in the table's root
// (`.data-table`). The host is a block-level flex column, so a `height` or a `max-height` of the app's limits the
// table, whose rows scroll then (the app's CSS wins); a carrier of the app's content (a child of the
// host, slotted to its place) has no box of its own.
function adoptTableStyleSheet(root: ShadowRoot, theme: UiTheme): void {
  const css = `${KEYFRAMES_CSS}
    :host { display: flex; flex-direction: column; min-height: 0; }
    :host([hidden]) { display: none; }
    ::slotted(*) { display: contents; }
    .data-table { ${BASE_CSS} ${ICON_CSS} ${GRID_CSS} ${PANELS_CSS} }`;
  root.adoptedStyleSheets = [themedStyleSheet(css, theme)];
}

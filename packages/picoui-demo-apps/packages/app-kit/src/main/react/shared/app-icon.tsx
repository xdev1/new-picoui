import type { ReactElement } from 'react';

import type { AppIcon } from '../api/index.js';

export { AppIconView };

/** An icon of the app's as content: a CSS image drawn as a mask in the text's color, or an element, its SVG as large. */
function AppIconView({ icon, fill = false }: { icon: AppIcon; fill?: boolean }): ReactElement {
  return typeof icon === 'string'
    ? (
      <span
        className="app-kit__icon"
        data-fill={fill ? '' : undefined}
        style={{ maskImage: icon }}
        aria-hidden
      />
    )
    : <span className="app-kit__own-icon" data-fill={fill ? '' : undefined} aria-hidden>{icon}</span>;
}

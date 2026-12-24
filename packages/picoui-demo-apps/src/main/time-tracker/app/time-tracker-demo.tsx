import { StrictMode } from 'react';
import type { Root } from 'react-dom/client';
import { createRoot } from 'react-dom/client';

import { createAppRouter } from './router.js';
import { TimeTrackerApp } from './time-tracker-app.js';

export { TimeTrackerDemo };

// The hash's start of the app's routes (`#time-tracker/reports`): the explorer's id of this page.
const HASH_PREFIX = 'time-tracker';

// The whole time tracker as a light DOM custom element, as high as its container: a React root with the app while
// the element is connected, its routes mirrored in the hash. Not registered: the page registers it under a tag of its
// choice. The look and the color scheme are the page's (its provider's theme); the app is English only.
class TimeTrackerDemo extends HTMLElement {
  #root: Root | undefined;
  #disposeRouter: (() => void) | undefined;

  connectedCallback(): void {
    const { router, dispose } = createAppRouter(this, HASH_PREFIX);

    this.#disposeRouter = dispose;
    this.#root = createRoot(this);
    this.#root.render(
      <StrictMode>
        <TimeTrackerApp router={router} />
      </StrictMode>,
    );
  }

  disconnectedCallback(): void {
    this.#root?.unmount();
    this.#disposeRouter?.();
    this.#root = undefined;
    this.#disposeRouter = undefined;
  }
}

import { StrictMode } from 'react';
import type { Root } from 'react-dom/client';
import { createRoot } from 'react-dom/client';

import { OrganizerApp } from './organizer-app.js';
import { createAppRouter } from './router.js';

export { OrganizerDemo };

// The hash's start of the app's routes (`#organizer/tasks`): the explorer's id of this page.
const HASH_PREFIX = 'organizer';

// The whole organizer as a light DOM custom element, as high as its container: a React root with the app while
// the element is connected, its routes mirrored in the hash. Not registered: the page registers it under a tag of its
// choice. The look and the color scheme are the page's (its provider's theme); the app is English only.
class OrganizerDemo extends HTMLElement {
  #root: Root | undefined;
  #disposeRouter: (() => void) | undefined;

  /** Closes the app where it is shown (a shell's task), set before it is connected; `null`: no close button. */
  close: (() => void) | null = null;

  connectedCallback(): void {
    const { router, dispose } = createAppRouter(this, HASH_PREFIX);

    this.#disposeRouter = dispose;
    this.#root = createRoot(this);
    this.#root.render(
      <StrictMode>
        <OrganizerApp router={router} close={this.close ?? undefined} />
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

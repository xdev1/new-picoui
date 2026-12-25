import { StrictMode } from 'react';
import type { Root } from 'react-dom/client';
import { createRoot } from 'react-dom/client';

import { createInMemoryRepositories, createInMemorySavedFilters } from '../infra/in-memory/index.js';
import { createFileCenterData, FileCenterApp } from './file-center-app.js';
import { createAppRouter } from './router.js';

export { FileCenterDemo };

// The hash's start of the app's routes (`#file-center/files/logos`): the explorer's id of this page.
const HASH_PREFIX = 'file-center';

// Made up, and the same as long as the page is open.
const data = createFileCenterData(createInMemoryRepositories(), createInMemorySavedFilters());

// The whole File Center as a light DOM custom element, as high as its container: a React root with the app while
// the element is connected, its routes mirrored in the hash. Not registered: the page registers it under a tag of its
// choice. The look and the color scheme are the page's (its provider's theme); the app is English only.
class FileCenterDemo extends HTMLElement {
  #root: Root | undefined;
  #disposeRouter: (() => void) | undefined;

  connectedCallback(): void {
    const { router, dispose } = createAppRouter(this, HASH_PREFIX);

    this.#disposeRouter = dispose;
    this.#root = createRoot(this);
    this.#root.render(
      <StrictMode>
        <FileCenterApp data={data} router={router} />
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

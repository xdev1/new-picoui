import { StrictMode } from 'react';
import type { Root } from 'react-dom/client';
import { createRoot } from 'react-dom/client';

import type { AppRootProps } from './app-root.js';
import { AppRoot } from './app-root.js';
import { AppRouter } from './app-router.js';

export type { AppElementOptions };
export { appElement };

/** What `appElement` takes: the `AppRoot`'s props (a function, called when the element is connected) and the hash. */
type AppElementOptions = {
  /** The app and its ports, made anew for each connection (the in-memory data start fresh). */
  root: () => Omit<AppRootProps, 'children'>;
  /** The start of the app's routes in the page's hash (`board-manager-next`: `#board-manager-next/meetings/m1`). */
  hashPrefix?: string;
};

/**
 * The whole app as a custom element (light DOM, as high as its container): a React root with the `AppRoot` and the
 * app's router while it is connected. Not registered: the page registers it under a tag of its choice.
 */
function appElement(options: AppElementOptions): CustomElementConstructor {
  return class AppElement extends HTMLElement {
    #root: Root | undefined;

    connectedCallback(): void {
      this.#root = createRoot(this);
      this.#root.render(
        <StrictMode>
          <AppRoot {...options.root()}>
            <AppRouter
              element={this}
              {...(options.hashPrefix === undefined ? {} : { hashPrefix: options.hashPrefix })}
            />
          </AppRoot>
        </StrictMode>,
      );
    }

    disconnectedCallback(): void {
      this.#root?.unmount();
      this.#root = undefined;
    }
  };
}

import type { AppRootElement } from 'picoui';

import { createHashRouter } from '../../router/hash-router.js';
import { pathFrom } from '../../router/paths.js';
import { addKitStyles } from '../../shared/kit-styles.js';
import type { AppPorts } from '../api/index.js';
import { elementOf, tags } from '../shared/elements.js';
import { answerWith } from './app-parts.js';
import { createApp } from './create-app.js';
import { showFrame } from './frame.js';

export type { AppElementOptions };
export { appElement };

/** What `appElement` takes: the app and its ports, and its place in the page's hash. */
type AppElementOptions = {
  /** The app and its ports, made anew for each connection (the in-memory data start fresh). */
  root: () => AppPorts;
  /**
   * The start of the app's routes in the page's hash (`boards`: `#boards/meetings/m1`), for an app
   * in a page that uses the hash itself. Without it: the whole hash (`#/meetings/m1`).
   */
  hashPrefix?: string;
};

/**
 * The whole app as a custom element (light DOM, as high as its container), without a framework. Not
 * registered: the page registers it under a tag of its choice.
 *
 * ```ts
 * customElements.define('board-manager', appElement({ root: () => ({ app, data }) }));
 * ```
 */
function appElement({ root: portsOf, hashPrefix }: AppElementOptions): CustomElementConstructor {
  return class AppElement extends HTMLElement {
    #running: AbortController | undefined;

    connectedCallback(): void {
      const running = new AbortController();
      const { signal } = running;
      const ports = portsOf();
      const { home, modules } = ports.app;
      const [first] = Object.keys(modules);
      const root = elementOf<AppRootElement>(tags.appRoot, { i18n: ports.i18n ?? null, theme: ports.theme ?? null });

      const router = createHashRouter({
        prefix: hashPrefix,
        element: this,
        start: home !== undefined || first === undefined ? '/' : pathFrom(first),
      });

      this.#running = running;
      addKitStyles(this.getRootNode() as Document | ShadowRoot);
      this.replaceChildren(root);

      const app = createApp(ports, root, router, signal);

      answerWith(this, app, signal);
      showFrame(root, app, signal);
      signal.addEventListener('abort', router.destroy, { once: true });
    }

    disconnectedCallback(): void {
      this.#running?.abort();
      this.#running = undefined;
      this.replaceChildren();
    }
  };
}

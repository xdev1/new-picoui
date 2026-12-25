import type { AppAdministrationElement, AppAdministrationHost } from 'app-api';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import { AppRoot } from 'picoui/react';

import { StoragesSection } from '../features/storages/index.js';

export { StoragesElement };

// What the administrators set up: the storages, on the app's page in the administration of pico:apps. English only.
class StoragesElement extends HTMLElement implements AppAdministrationElement {
  host!: AppAdministrationHost;

  #end: (() => void) | undefined;

  connectedCallback(): void {
    const { host } = this;
    const root = createRoot(this);

    const render = () =>
      root.render(
        <StrictMode>
          <AppRoot theme={host.theme}>
            <StoragesSection host={host} />
          </AppRoot>
        </StrictMode>,
      );

    const unsubscribe = host.onChange(render);

    render();

    this.#end = () => {
      unsubscribe();
      root.unmount();
    };
  }

  disconnectedCallback(): void {
    this.#end?.();
    this.#end = undefined;
  }
}

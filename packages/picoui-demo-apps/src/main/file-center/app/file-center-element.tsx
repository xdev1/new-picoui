import type { AppElement, AppHost } from 'app-api';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import type { Theme } from 'picoui/react';

import { createHttpRepositories, createSettingsSavedFilters } from '../infra/http/index.js';
import { createFileCenterData, FileCenterApp } from './file-center-app.js';
import { createHostedRouter } from './router.js';

export { FileCenterElement };

// The File Center in pico:apps: its data is the server's, its routes are the browser's URLs below the shell's path for it, its look is the
// shell's theme. English only, so the shell's language changes nothing.
class FileCenterElement extends HTMLElement implements AppElement {
  host!: AppHost;

  #end: (() => void) | undefined;

  connectedCallback(): void {
    const { host } = this;
    const data = createFileCenterData(createHttpRepositories(host.fetch), createSettingsSavedFilters(host.settings));
    const router = createHostedRouter(host.basePath);
    const root = createRoot(this);

    const render = () => {
      applyTheme(this, host.theme);
      root.render(
        <StrictMode>
          <FileCenterApp data={data} router={router} theme={host.theme} />
        </StrictMode>,
      );
    };

    const unsubscribe = host.onChange(render);

    render();

    this.#end = () => {
      unsubscribe();
      root.unmount();
      // The router's history has replaced the browser's `pushState()`: gives it back.
      router.history.destroy();
    };
  }

  disconnectedCallback(): void {
    this.#end?.();
    this.#end = undefined;
  }
}

// The app's CSS reads the theme from custom properties (`textColor`: `--ui-text-color`), which picoui's explorer sets
// on the page; here they are the app's own.
function applyTheme(element: HTMLElement, theme: Theme): void {
  for (const [key, value] of Object.entries(theme)) {
    element.style.setProperty(`--ui-${key.replaceAll(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}`, value);
  }

  element.style.fontFamily = theme.fontFamily;
}

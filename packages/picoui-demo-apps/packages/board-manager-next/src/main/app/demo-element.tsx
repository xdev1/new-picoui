import { DataRoot, RouterRoot } from 'app-kit';
import { inMemory } from 'domain-spec/engine';
import { StrictMode } from 'react';
import type { Root } from 'react-dom/client';
import { createRoot } from 'react-dom/client';

import { AppRoot } from 'picoui/react';

import { engine } from '../engine/engine.js';
import { currentUser, seeds, TIME_ZONE } from '../engine/seed.js';
import { App } from './app.js';
import './board-manager-next.css';

export { BoardManagerNextDemo };

/**
 * The app as a custom element for picoui's explorer (not registered), its paths in the hash after its id, its data in
 * memory, made anew with each connection.
 */
class BoardManagerNextDemo extends HTMLElement {
  #root: Root | undefined;

  connectedCallback(): void {
    const data = inMemory(engine, { seed: seeds(), timeZone: TIME_ZONE }).dataFor(currentUser);

    this.#root = createRoot(this);
    this.#root.render(
      <StrictMode>
        <DataRoot data={data}>
          <RouterRoot prefix="board-manager-next" element={this}>
            <AppRoot>
              <App />
            </AppRoot>
          </RouterRoot>
        </DataRoot>
      </StrictMode>,
    );
  }

  disconnectedCallback(): void {
    this.#root?.unmount();
    this.#root = undefined;
  }
}

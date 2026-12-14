import type { ReactNode } from 'react';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

export { reactRootElement };

// A demo's React side as a light DOM custom element: a React root with `content` while the element is connected.
// Not registered: the page registers it under a tag of its choice.
function reactRootElement(content: () => ReactNode): CustomElementConstructor {
  return class extends HTMLElement {
    #unmount: (() => void) | undefined;

    connectedCallback(): void {
      const root = createRoot(this);

      root.render(<StrictMode>{content()}</StrictMode>);
      this.#unmount = () => root.unmount();
    }

    disconnectedCallback(): void {
      this.#unmount?.();
      this.#unmount = undefined;
    }
  };
}

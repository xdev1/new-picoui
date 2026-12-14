import { mountReactDemo } from './react/react-demo.js';

export { FileUploadReactDemo };

// The demo of the file upload's React component, as a light DOM custom element without attributes: its React root
// lives while the element is connected. Exported and not registered, like `FileUploadDemo`.
class FileUploadReactDemo extends HTMLElement {
  #unmount: (() => void) | undefined;

  connectedCallback(): void {
    this.#unmount = mountReactDemo(this);
  }

  disconnectedCallback(): void {
    this.#unmount?.();
    this.#unmount = undefined;
  }
}

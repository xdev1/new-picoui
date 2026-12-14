import { mountDataTableReactDemo } from './react/react-demo.js';

export { DataTableReactDemo };

// The demo of the data table's React component, as a light DOM custom element without attributes: its React root
// lives while the element is connected. Exported and not registered, like `DataTableDemo`.
class DataTableReactDemo extends HTMLElement {
  #unmount: (() => void) | undefined;

  connectedCallback(): void {
    this.classList.add('data-table-demo');
    this.#unmount = mountDataTableReactDemo(this);
  }

  disconnectedCallback(): void {
    this.#unmount?.();
    this.#unmount = undefined;
  }
}

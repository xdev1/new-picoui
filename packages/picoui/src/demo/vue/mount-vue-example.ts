import type { Component } from 'vue';
import { createApp } from 'vue';

export { mountVueExample };

// Runs an example of the Vue guide in `container`, an app of its own; returns the function that ends it.
function mountVueExample(container: HTMLElement, example: Component): () => void {
  const app = createApp(example);

  app.mount(container);

  return () => app.unmount();
}

import type { Component } from 'vue';
import { createApp, h } from 'vue';

import { AppRoot } from '../../main/vue/index.js';

export { mountVueExample };

// Runs a Vue example in `container`, an app of its own, inside an `AppRoot` without props unless it has one itself
// (`ownRoot`); returns the function that ends it.
function mountVueExample(container: HTMLElement, example: Component, ownRoot: boolean): () => void {
  const app = createApp(ownRoot ? example : { render: () => h(AppRoot, null, { default: () => h(example) }) });

  app.mount(container);

  return () => app.unmount();
}

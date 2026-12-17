import { afterEach } from 'vitest';
import type { App, VNode } from 'vue';
import { createApp } from 'vue';

export { mount, unmount };

let app: App | undefined;

// Renders the tree in an app of its own; returns its first element.
function mount<E extends HTMLElement>(render: () => VNode): E {
  const container = document.createElement('div');

  document.body.append(container);
  app = createApp({ render });
  app.mount(container);

  return container.firstElementChild as E;
}

function unmount(): void {
  app?.unmount();
  app = undefined;
}

afterEach(() => {
  unmount();
  document.body.replaceChildren();
});

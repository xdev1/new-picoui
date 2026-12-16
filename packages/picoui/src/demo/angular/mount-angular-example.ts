import type { ApplicationRef, Type } from '@angular/core';

export { mountAngularExample };

// Runs an example of the Angular guide in `container`, an app of its own; returns the function that ends it. Angular is
// loaded here, with the first example shown: its compiler before everything else, since the templates (and the parts of
// Angular's own packages) are compiled in the browser.
function mountAngularExample(container: HTMLElement, load: () => Promise<Type<unknown>>): () => void {
  let app: ApplicationRef | undefined;
  let ended = false;

  const start = async (): Promise<void> => {
    await import('@angular/compiler');

    const { createApplication } = await import('@angular/platform-browser');
    const example = await load();

    if (ended) {
      return;
    }

    const created = await createApplication();

    if (ended) {
      created.destroy();
      return;
    }

    const host = document.createElement('div');

    app = created;
    container.append(host);
    app.bootstrap(example, host);
  };

  void start();

  return () => {
    ended = true;
    app?.destroy();
  };
}

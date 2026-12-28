import type { Watch } from '../../data/data-cache.js';
import type { FormOptions as AnyFormOptions } from '../../form/form.js';
import { createForm } from '../../form/form.js';
import { createTexts } from '../../texts/texts.js';
import type { ElementKit } from '../api/index.js';
import { createFormHandle } from '../form/form-handle.js';
import type { AppParts } from './app-parts.js';
import { appAround } from './app-parts.js';
import { createKitReader } from './kit-reader.js';

export type { KitHost };
export { kitOf };

/** A custom element with reactive controllers: Lit's, or any other with these two. */
type KitHost = HTMLElement & {
  addController(controller: {
    hostConnected(): void;
    hostDisconnected(): void;
    hostUpdate(): void;
    hostUpdated(): void;
  }): void;
  requestUpdate(): void;
};

/**
 * The app for a custom element of its own (a Lit element, or any with reactive controllers), in a
 * field of its class. What it gives is there once the element is in the app; what a render reads of
 * it renders the element again when it changes.
 *
 * ```ts
 * class HomePage extends LitElement {
 *   readonly #kit = kitOf(this);
 *
 *   override render() {
 *     return html`${this.#kit.list(meeting).total} meetings`;
 *   }
 * }
 * ```
 */
function kitOf(host: KitHost): ElementKit {
  const update = () => host.requestUpdate();
  const followed = new Set<{ subscribe(listener: () => void): () => void }>();
  let app: Watch<AppParts> | undefined;
  let ends: readonly (() => void)[] = [];

  const reader = createKitReader(() => {
    app ??= appAround(host);

    return app;
  }, update);

  host.addController({
    hostConnected: () => {
      app = appAround(host);
      ends = [app, ...followed].map((each) => each.subscribe(update));
      update();
    },
    hostDisconnected: () => {
      ends.forEach((end) => end());
      ends = [];
      reader.stop();
      app = undefined;
    },
    hostUpdate: reader.begin,
    hostUpdated: reader.end,
  });

  // Its own texts until the element is in the app.
  const noTexts = createTexts(undefined, {});

  return Object.defineProperties(
    {
      form: (source: Parameters<typeof createForm>[0], options: AnyFormOptions = {}) => {
        const model = createForm(source, { ...options, files: () => app?.state().files }, noTexts);

        followed.add(model);

        return createFormHandle(model, () => {
          const kit = app?.state().kit;

          return { texts: kit?.texts ?? noTexts, data: kit?.data };
        });
      },
    },
    Object.getOwnPropertyDescriptors(reader.kit),
  ) as unknown as ElementKit;
}

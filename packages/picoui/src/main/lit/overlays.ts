import { nothing, render } from 'lit';

import { overlayTargetOf } from '../components/shared/ui-context.js';
import type { DialogsControllerOf, ToastsControllerOf } from '../wrappers/api/index.js';
import type { ContentPortals } from '../wrappers/content-portals.js';
import type { Overlays } from '../wrappers/overlays.js';
import { createOverlays } from '../wrappers/overlays.js';
import type { LitContent } from './api/index.js';

export { DialogsController, ToastsController };

/**
 * The dialogs of an app or a part of it, as promises of their answers, with Lit content:
 * `new DialogsController(this)`. The controller of the main entry with templates as well: the same methods, the same
 * place (the `<ui-app-root>` `host` is in, else the page's), and a Lit element's open dialogs are aborted when it is
 * disconnected. A listener in a template is called with `host` as its `this`, as in the element's own.
 */
class DialogsController {
  constructor(host?: Element) {
    const { dialogs } = overlaysOf(host);

    Object.assign(this, dialogs);

    if (host !== undefined && isControllerHost(host)) {
      host.addController({ hostDisconnected: () => dialogs.abortAll() });
    }
  }
}

// The methods, which the constructor gives each controller.
interface DialogsController extends DialogsControllerOf<LitContent> {}

/**
 * The toasts of an app or a part of it, with Lit content: `new ToastsController(this)`. The controller of the main
 * entry with templates as well: the same methods, the same place, a stack of its own.
 */
class ToastsController {
  constructor(host?: Element) {
    const overlays = overlaysOf(host);

    Object.assign(this, overlays.toasts, { destroy: () => overlays.dispose() });
  }
}

// The methods, which the constructor gives each controller.
interface ToastsController extends ToastsControllerOf<LitContent> {
  /** Closes every toast and removes the stack: the controller is not used again. */
  destroy(): void;
}

type ControllerHost = Element & { addController(controller: { hostDisconnected(): void }): void };

const isControllerHost = (host: Element): host is ControllerHost =>
  typeof (host as Partial<ControllerHost>).addController === 'function';

function overlaysOf(host: Element | undefined): Overlays<LitContent> {
  const overlays = createOverlays<LitContent>({
    mountTarget: () => overlayTargetOf(host),
    // The one of the place they are mounted in.
    provider: undefined,
    sharedToasts: null,
    // No `DialogForm`: a form dialog's `process` or loop asks the form itself.
    withForm: (content) => content,
  });

  renderPortals(overlays.portals, host);

  return overlays;
}

// Renders each place's content into its container, at once; what is no longer there ends (its directives too).
function renderPortals(portals: ContentPortals<LitContent>, host: Element | undefined): void {
  let shown: ReadonlyMap<HTMLElement, LitContent> = new Map();

  portals.subscribe(() => {
    const before = shown;

    shown = new Map(portals.snapshot().map((entry) => [entry.container, entry.content]));

    for (const container of before.keys()) {
      if (!shown.has(container)) {
        render(nothing, container);
      }
    }

    for (const [container, content] of shown) {
      if (before.get(container) !== content) {
        render(content, container, host === undefined ? {} : { host });
      }
    }
  });
}

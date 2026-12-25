import { ToastsController } from 'picoui';
import { overlayTargetOf } from 'picoui/internal';

export { toastsAt };

// One stack for all managers in a provider: a stack each would lie over one another.
const controllers = new WeakMap<ParentNode, ToastsController>();

/** The toasts in the provider an element is in, so in its theme and texts. */
function toastsAt(element: Element): ToastsController {
  const target = overlayTargetOf(element);

  return controllers.getOrInsertComputed(
    target,
    () => new ToastsController(target instanceof Element ? target : undefined),
  );
}

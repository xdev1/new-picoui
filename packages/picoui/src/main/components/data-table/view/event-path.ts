export { closestOf, listen, pathFrom };

// The table renders into a shadow root, and the app's content is slotted into it from the light DOM: an event's target
// may be a node of the app, whose own tree does not lead to the row it shows in. The event's path does.

// The nearest of the table's own elements that the event passed and that matches `selector`: like `closest()` from
// the event's origin, along its path. Only elements of the root the listener is on (`currentTarget`): not the app's
// (a table of the app's in a cell has rows of its own), not those inside the table's fields.
function closestOf<E extends Element = HTMLElement>(event: Event, selector: string): E | null {
  const root = event.currentTarget;

  for (const node of event.composedPath()) {
    if (node === root) {
      break;
    }

    if (node instanceof Element && node.getRootNode() === root && node.matches(selector)) {
      return node as E;
    }
  }

  return null;
}

// The elements the event passed from `from` (inclusive) to `to` (exclusive), outwards; none when it did not pass
// both in that order.
function pathFrom(event: Event, from: Element, to: Element): readonly Element[] {
  const path = event.composedPath().filter((node): node is Element => node instanceof Element);
  const start = path.indexOf(from);
  const end = path.indexOf(to);

  return start === -1 || end === -1 || end < start ? [] : path.slice(start, end);
}

// A listener on the table's shadow root (or its host), typed by the event's name like an element's; returns the
// function that removes it.
function listen<Type extends keyof HTMLElementEventMap>(
  target: EventTarget,
  type: Type,
  listener: (event: HTMLElementEventMap[Type]) => void,
  options?: AddEventListenerOptions,
): () => void {
  const handler = listener as EventListener;

  target.addEventListener(type, handler, options);

  return () => target.removeEventListener(type, handler, options);
}

export { elementOf, hasOpenPopup, isFilled, slotOf };

// An element with a class and its children.
function elementOf<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className: string,
  ...children: Node[]
): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag);

  element.className = className;
  element.append(...children);

  return element;
}

// A slot; without a name the default one.
function slotOf(name = ''): HTMLSlotElement {
  const slot = document.createElement('slot');

  if (name !== '') {
    slot.name = name;
  }

  return slot;
}

// Whether a slot has content of the app's (an element, or text that is not only white space), also through a slot
// that forwards it (an element inside another's shadow root).
function isFilled(slot: HTMLSlotElement): boolean {
  return slot.assignedNodes({ flatten: true }).some((node) =>
    node.nodeType === Node.ELEMENT_NODE || (node.textContent ?? '').trim() !== ''
  );
}

// Whether an element shows a popup of its own (a menu button's menu, a popover's trigger): it, or the control in its
// shadow root, says so (`aria-expanded`). A tooltip is not shown meanwhile: it would lie over the popup or beside it.
function hasOpenPopup(element: Element): boolean {
  const expanded = '[aria-expanded="true"]';

  return element.matches(expanded) || element.shadowRoot?.querySelector(expanded) != null;
}

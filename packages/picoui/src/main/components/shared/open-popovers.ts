export { closePopoverIn, noteOpenPopover };

// The popovers that may be open, the one opened last at the end. The browser tells nothing of one removed from the
// page while it is open, so each is asked before it counts.
const opened = new Set<HTMLElement>();

const isOpen = (popover: HTMLElement) => popover.isConnected && popover.matches(':popover-open');

/** An element has opened its popover, which the browser closes (`popover="auto"`: Escape, a press outside). */
function noteOpenPopover(popover: HTMLElement): void {
  for (const each of opened) {
    if (each === popover || !isOpen(each)) {
      opened.delete(each);
    }
  }

  opened.add(popover);
}

/**
 * Closes the popover opened last inside an element, also one in a shadow root or a slot; whether there was one. For a
 * dialog, which handles Escape itself: the key is the popover's then, which the browser alone would close.
 */
function closePopoverIn(container: Element): boolean {
  const popover = [...opened].findLast((each) => isOpen(each) && isInside(each, container));

  popover?.hidePopover();

  return popover !== undefined;
}

function isInside(element: Element, container: Element): boolean {
  let node: Node | null = element;

  while (node !== null && node !== container) {
    node = (node as Partial<Element>).assignedSlot ?? node.parentNode ?? (node as Partial<ShadowRoot>).host ?? null;
  }

  return node !== null;
}

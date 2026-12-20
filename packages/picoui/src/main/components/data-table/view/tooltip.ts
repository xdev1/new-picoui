import { hasOpenPopup } from '../../shared/elements.js';
import { closestOf, listen } from './event-path.js';

export { listenForTips };

// A tip shows after the pointer rested this long on its control (ms).
const TIP_DELAY = 300;

// The distance of a tip from its control (px).
const TIP_GAP = 6;

// The tips of the table's controls (`data-tip`: icon-only buttons, a sort button): one tooltip element for the whole
// table (`tooltipOf`, a manual popover), shown above the control the pointer rests on or the keyboard focuses, below
// when there is no room. A press, a key or leaving hides it; none while the control shows a popup of its own (a
// menu button's menu). Returns the function that removes the listeners.
function listenForTips(root: ShadowRoot, tooltipOf: () => HTMLElement | null): () => void {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let shownFor: Element | undefined;

  const hide = () => {
    clearTimeout(timer);
    shownFor = undefined;

    const tooltip = tooltipOf();

    if (tooltip?.matches(':popover-open') === true) {
      tooltip.hidePopover();
    }
  };

  const show = (control: Element) => {
    const tooltip = tooltipOf();
    const tip = control.getAttribute('data-tip');

    if (
      tooltip === null || tip === null || tip === '' || !control.isConnected || hasOpenPopup(control)
      || typeof tooltip.showPopover !== 'function'
    ) {
      return;
    }

    tooltip.textContent = tip;
    tooltip.showPopover();
    shownFor = control;

    const box = control.getBoundingClientRect();
    const own = tooltip.getBoundingClientRect();
    const above = box.top - own.height - TIP_GAP;
    const left = Math.min(Math.max(box.left + (box.width - own.width) / 2, 4), window.innerWidth - own.width - 4);

    tooltip.style.left = `${left}px`;
    tooltip.style.top = `${above >= 4 ? above : box.bottom + TIP_GAP}px`;
  };

  const controlOf = (event: Event) => closestOf<Element>(event, '[data-tip]');

  const pointerOver = (event: PointerEvent) => {
    const control = controlOf(event);

    if (control === null) {
      hide();
    } else if (control !== shownFor && event.pointerType !== 'touch') {
      clearTimeout(timer);
      timer = setTimeout(() => show(control), TIP_DELAY);
    }
  };

  // The keyboard's focus shows the tip at once; a click's focus does not.
  const focusIn = (event: FocusEvent) => {
    const control = controlOf(event);

    if (control?.matches(':focus-visible') === true) {
      show(control);
    }
  };

  const removals = [
    listen(root, 'pointerover', pointerOver),
    // Leaving does not bubble: on the host, the table's whole box.
    listen(root.host, 'pointerleave', hide),
    listen(root, 'pointerdown', hide),
    listen(root, 'keydown', hide),
    listen(root, 'focusin', focusIn),
    listen(root, 'focusout', hide),
  ];

  return () => {
    hide();

    for (const remove of removals) {
      remove();
    }
  };
}

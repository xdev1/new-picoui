import type { TableModel } from '../state/table-model.js';
import { closestOf, listen, pathFrom } from './event-path.js';

export { isTextEditingTarget, listenToRows };

// Elements that do something of their own: a click on them (or inside them) is theirs. The table's own controls are
// marked (`data-control`: they are custom elements).
const controls = 'a, button, input, select, textarea, label, summary, details, video, audio, iframe, '
  + '[role="button"], [role="link"], [role="checkbox"], [role="switch"], [role="menuitem"], [role="tab"], '
  + '[tabindex], [contenteditable], [data-control]';

// In the detail cell, pictures are their own targets too.
const ownTargets = `${controls}, img, svg, canvas`;

const textEditingElements = 'textarea, select, input:not([type="checkbox"], [type="radio"]), [contenteditable]';

// A row of the page as the events find it: a data row, its detail row or its card (`data-row-key`).
type RowHit = { element: HTMLElement; key: string };

// The events of the rows, on the table's shadow root (one listener each, whatever is rendered; the app's content in a
// cell is slotted, so what was hit is read from the event's path, `event-path.ts`): a click selects (like a file
// manager), a double click runs the default action, and the keys of a focused row (single selection: the row itself
// is focusable) select it or move on. Returns the function that removes the listeners.
function listenToRows<Row>(root: ShadowRoot, model: () => TableModel<Row> | undefined): () => void {
  const rowOf = (key: string, current: TableModel<Row>) =>
    current.view().rows.find((row) => current.keyOf(row) === key);

  // The row of the last single click (a double click's first): the selection's bar may have moved the rows below the
  // resting pointer since, so the second click may hit another row, or the header.
  let clickedKey: string | undefined;

  // A click anywhere on the page ends it (before the table sees the click itself).
  const forgetRow = (event: MouseEvent) => {
    if (event.detail < 2) {
      clickedKey = undefined;
    }
  };

  const hasMovedAway = (event: MouseEvent) => clickedKey !== undefined && rowHitOf(event)?.key !== clickedKey;

  // Before anything in the table gets the click: a second one that hits something else is not meant for it.
  const captureClick = (event: MouseEvent) => {
    if (event.detail < 2) {
      const hit = rowHitOf(event);

      clickedKey = hit !== undefined && isRowTarget(event, hit.element) ? hit.key : undefined;
    } else if (hasMovedAway(event)) {
      event.preventDefault();
      event.stopPropagation();
    }
  };

  const captureDoubleClick = (event: MouseEvent) => {
    const current = model();

    if (current === undefined || clickedKey === undefined || !hasMovedAway(event)) {
      return;
    }

    const row = rowOf(clickedKey, current);

    event.preventDefault();
    event.stopPropagation();

    if (row !== undefined) {
      current.runDefaultAction(row);
    }
  };

  const click = (event: MouseEvent) => {
    const current = model();
    const hit = rowHitOf(event);

    if (current === undefined || hit === undefined || current.view().selection === 'none') {
      return;
    }

    const selectCell = closestOf(event, '[data-select]');

    // The free space of the selection cell is a click on its checkbox, with Shift for a range; the checkbox itself
    // reports its click too (its `change` does not know the Shift key).
    if (selectCell !== null && hit.element.contains(selectCell)) {
      // The checkbox shows the selection (set by the render), never a state of its own.
      event.preventDefault();
      current.selection.toggle(hit.key, event.shiftKey);
    } else if (isPlainRowClick(event, hit.element) && event.detail < 2) {
      // The second click of a double click changes nothing on its own.
      current.selection.click(hit.key, event.shiftKey, event.ctrlKey || event.metaKey);
    }
  };

  // A double click on a row runs its default action. No text selection guard, unlike the single click: the double
  // click itself selects a word.
  const doubleClick = (event: MouseEvent) => {
    const current = model();
    const hit = rowHitOf(event);
    const row = current === undefined || hit === undefined ? undefined : rowOf(hit.key, current);

    if (current !== undefined && hit !== undefined && row !== undefined && isRowTarget(event, hit.element)) {
      current.runDefaultAction(row);
    }
  };

  // Shift + mouse down would select the text between the last click and this one, and the second mouse down of a
  // double click a word. Neither is wanted where the gesture already means something else; inside a text input
  // nothing is suppressed.
  const mouseDown = (event: MouseEvent) => {
    const current = model();
    const hit = rowHitOf(event);

    if (current === undefined || hit === undefined || isTextEditingTarget(event.target)) {
      return;
    }

    const view = current.view();
    const range = view.selection === 'multi' && event.shiftKey;
    const word = view.hasDefaultAction && event.detail >= 2 && isRowTarget(event, hit.element);

    if (range || word) {
      event.preventDefault();
    }
  };

  const keyDown = (event: KeyboardEvent) => {
    const current = model();

    if (current === undefined || event.defaultPrevented || event.isComposing) {
      return;
    }

    const view = current.view();
    const target = event.target;
    const focusedRow = target instanceof HTMLElement && target.hasAttribute('data-row-key') ? target : undefined;

    // Escape clears the selection, unless it belongs to something else (a text being edited, an open form).
    if (event.key === 'Escape' && view.selectionActive && !isTextEditingTarget(target) && view.edit === undefined) {
      event.preventDefault();
      current.selection.clear();

      return;
    }

    // Single selection: Space selects the focused row, the arrows move to the previous or next row and select it.
    if (view.selection !== 'single' || focusedRow === undefined || event.altKey || event.ctrlKey || event.metaKey) {
      return;
    }

    const step = event.key === 'ArrowDown' ? 1 : event.key === 'ArrowUp' ? -1 : 0;

    if (event.key === ' ') {
      event.preventDefault();
      current.selection.selectOnly(focusedRow.dataset['rowKey'] ?? '');
    } else if (step !== 0) {
      const rows = [...root.querySelectorAll<HTMLElement>('[data-row-key][tabindex]')];
      const next = rows[rows.indexOf(focusedRow) + step];

      if (next !== undefined) {
        event.preventDefault();
        next.focus();
        current.selection.selectOnly(next.dataset['rowKey'] ?? '');
      }
    }
  };

  const removals = [
    listen(root.ownerDocument, 'click', forgetRow, { capture: true }),
    listen(root, 'click', captureClick, { capture: true }),
    listen(root, 'dblclick', captureDoubleClick, { capture: true }),
    listen(root, 'click', click),
    listen(root, 'dblclick', doubleClick),
    listen(root, 'mousedown', mouseDown),
    listen(root, 'keydown', keyDown),
  ];

  return () => {
    for (const remove of removals) {
      remove();
    }
  };
}

function rowHitOf(event: Event): RowHit | undefined {
  const element = closestOf(event, '[data-row-key]');
  const key = element?.dataset['rowKey'];

  return element == null || key === undefined || element.hasAttribute('data-edit-form') ? undefined : { element, key };
}

// Is this click a click on the row itself, one that should select it? Not when the user selected some text with the
// mouse and released over the row.
function isPlainRowClick(event: MouseEvent, row: HTMLElement): boolean {
  return isRowTarget(event, row) && !window.getSelection()?.toString();
}

// Did this event hit a cell of the row (a direct child of it), and not a control in it?
// - Not a control cell (`data-control`: the handle, the actions) and not the selection cell (`data-select`).
// - A data cell: all of it counts (its free space, its text, whatever the app rendered), except a control and anything
//   inside one: a double click on a name runs the default action; a drag still selects text.
// - The detail cell (`data-detail`): its free space and its plain text, and of what the app rendered only the layout
//   elements: its text stays selectable by a double click.
function isRowTarget(event: MouseEvent, row: HTMLElement): boolean {
  const target = event.target;

  if (!(target instanceof Element)) {
    return false;
  }

  const cell = event.composedPath().find((node): node is Element =>
    node instanceof Element && node.parentElement === row
  );

  if (cell === undefined || cell.hasAttribute('data-control') || cell.hasAttribute('data-select')) {
    return false;
  }

  // What the event passed from its target to the cell: the app's elements, their slot.
  const inside = pathFrom(event, target, cell);

  if (cell.hasAttribute('data-detail')) {
    return target === cell || isLayoutSpace(target, inside);
  }

  return !inside.some((element) => element.matches(controls));
}

// A layout element inside the detail cell: no text of its own and not a control (nor inside one). A click on it is a
// click on the empty space beside the content. An element with text of its own stays its own target, so its words can
// be selected and copied. `inside`: the elements from it to the cell.
function isLayoutSpace(target: Element, inside: readonly Element[]): boolean {
  if (inside.some((element) => element.matches(ownTargets))) {
    return false;
  }

  return ![...target.childNodes].some((node) =>
    node.nodeType === Node.TEXT_NODE && (node.textContent ?? '').trim() !== ''
  );
}

// Is this inside something where the user selects or edits text themselves?
function isTextEditingTarget(target: EventTarget | null): boolean {
  return target instanceof Element && target.closest(textEditingElements) !== null;
}

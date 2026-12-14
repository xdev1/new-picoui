import { MIN_COLUMN_WIDTH } from '../core/column-widths.js';
import type { ColumnState } from '../state/column-state.js';

export { startColumnResize };

// A pointer went down on the resize handle of a column's header: until it goes up, the column is as wide as the
// pointer drags it (the handle keeps the pointer; its listeners live as long as the drag, whatever is rendered
// meanwhile). The other columns are fixed at their widths first, so only this one changes.
function startColumnResize(
  event: PointerEvent,
  columns: ColumnState,
  columnKey: string,
  shownColumns: readonly { key: string; resizable?: boolean | undefined }[],
): void {
  const handle = event.currentTarget;
  const cell = handle instanceof HTMLElement ? handle.parentElement : null;

  if (!(handle instanceof HTMLElement) || cell === null || event.button !== 0) {
    return;
  }

  event.preventDefault();

  const startX = event.clientX;
  const startWidth = cell.getBoundingClientRect().width;
  // "Wider" is towards the end edge: on the left in a right-to-left table.
  const sign = getComputedStyle(cell).direction === 'rtl' ? -1 : 1;

  const move = (moved: PointerEvent) => {
    const width = Math.round(startWidth + sign * (moved.clientX - startX));

    columns.resize(columnKey, Math.max(MIN_COLUMN_WIDTH, width));
  };

  const end = () => {
    handle.removeAttribute('data-dragging');
    handle.removeEventListener('pointermove', move);
    handle.removeEventListener('pointerup', end);
    handle.removeEventListener('pointercancel', end);
  };

  try {
    handle.setPointerCapture(event.pointerId);
  } catch {
    // Not a pointer the browser knows of (a synthetic event): the handle gets its events all the same.
  }

  handle.setAttribute('data-dragging', '');
  handle.addEventListener('pointermove', move);
  handle.addEventListener('pointerup', end);
  handle.addEventListener('pointercancel', end);
  columns.freeze(shownColumns);
}

export { RowDrag };

type RowDragHost = {
  // The grid element (`role="table"`), whose lines (`[data-line]`) are measured and moved.
  grid: () => HTMLElement | null;
  // The number of lines, and whether rows can be moved now.
  lineCount: () => number;
  enabled: () => boolean;
  // Moves the row of the line `from` into the slot `slot` of the other lines.
  move: (from: number, slot: number) => void;
};

type Bounds = { top: number; bottom: number };

// Moving rows by dragging their handle (pointer: mouse, touch, pen) or with the keyboard (Alt+ArrowUp/ArrowDown on the
// handle; a group header counts as a line, so a row passes into the next group). During a drag, the row follows the
// pointer (within the lines of the page), and the lines between its old and its new place slide aside to make room:
// only their `translate` changes (set here, not by a render) until the release, which moves the row. Escape and a
// cancelled pointer end the drag without a move.
class RowDrag {
  readonly #host: RowDragHost;

  constructor(host: RowDragHost) {
    this.#host = host;
  }

  // A pointer went down on the handle of the row of the line `from`.
  start(event: PointerEvent, from: number): void {
    const handle = event.currentTarget;
    const grid = this.#host.grid();
    const scroller = grid?.parentElement;

    if (
      !this.#host.enabled() || event.button !== 0 || grid == null || scroller == null
      || !(handle instanceof HTMLElement)
    ) {
      return;
    }

    // No text selection and no scrolling (touch) while dragging; the handle keeps the pointer.
    event.preventDefault();

    // Measured once, before anything moves, in the coordinates of the rows area's content: a scroll during the drag
    // counts too.
    const lines = linesOf(grid);
    const startScroll = scroller.scrollTop;
    const bounds = lines.map((line) => boundsOf(line, startScroll));
    const own = bounds[from];

    if (own === undefined) {
      return;
    }

    const first = bounds[0] ?? own;
    const last = bounds.at(-1) ?? own;
    const height = own.bottom - own.top;
    const startY = event.clientY;
    let pointerY = startY;
    let to = from;

    try {
      handle.setPointerCapture(event.pointerId);
    } catch {
      // Not a pointer the browser knows of (a synthetic event): the handle gets its events all the same.
    }

    // The row follows the pointer, but is shown within the rows (never over the header or below the last row). Its new
    // slot: how many of the other lines have their middle above its middle (where the pointer took it, not where it is
    // shown: so the first and the last place can be reached also when the rows differ in height).
    const update = () => {
      const moved = pointerY - startY + scroller.scrollTop - startScroll;
      const offset = Math.min(Math.max(moved, first.top - own.top), last.bottom - own.bottom);
      const middle = (own.top + own.bottom) / 2 + moved;

      to = bounds.filter((bound, index) => index !== from && (bound.top + bound.bottom) / 2 < middle).length;
      showDrag(lines, from, to, offset, height);
    };

    const onMove = (moved: PointerEvent) => {
      pointerY = moved.clientY;
      update();
    };

    const finish = (commit: boolean) => {
      handle.removeEventListener('pointermove', onMove);
      handle.removeEventListener('pointerup', onUp);
      handle.removeEventListener('pointercancel', onCancel);
      scroller.removeEventListener('scroll', update);
      window.removeEventListener('keydown', onKey, true);
      grid.removeAttribute('data-dragging');
      clearDrag(lines);

      if (commit) {
        this.#host.move(from, to);
      }
    };

    const onUp = () => finish(true);
    const onCancel = () => finish(false);

    const onKey = (key: KeyboardEvent) => {
      if (key.key === 'Escape') {
        key.stopPropagation();
        finish(false);
      }
    };

    grid.setAttribute('data-dragging', '');
    showDrag(lines, from, to, 0, height);
    handle.addEventListener('pointermove', onMove);
    handle.addEventListener('pointerup', onUp);
    handle.addEventListener('pointercancel', onCancel);
    scroller.addEventListener('scroll', update);
    window.addEventListener('keydown', onKey, true);
  }

  // A key on the handle of the row of the line `index`: Alt+ArrowUp and Alt+ArrowDown move it by one line.
  keyDown(event: KeyboardEvent, index: number): void {
    const by = event.key === 'ArrowUp' ? -1 : event.key === 'ArrowDown' ? 1 : 0;
    const handle = event.currentTarget;

    if (!this.#host.enabled() || !event.altKey || by === 0) {
      return;
    }

    event.preventDefault();

    if (index + by >= 0 && index + by < this.#host.lineCount()) {
      this.#host.move(index, index + by);
    }

    // The row keeps its elements, but moving a focused element in the DOM may take its focus away.
    requestAnimationFrame(() => {
      if (handle instanceof HTMLElement && handle.isConnected) {
        handle.focus();
      }
    });
  }
}

// The lines of the rows area, in the order shown: a group header, or a data row with its detail row.
function linesOf(grid: HTMLElement): HTMLElement[] {
  return [...grid.querySelectorAll<HTMLElement>('[data-line]')];
}

function boundsOf(line: HTMLElement, scroll: number): Bounds {
  const rect = line.getBoundingClientRect();

  return { top: rect.top + scroll, bottom: rect.bottom + scroll };
}

// The dragged line moved with the pointer; the lines it passes moved aside by its height: up when it moves down, down
// when it moves up.
function showDrag(lines: readonly HTMLElement[], from: number, to: number, offset: number, height: number): void {
  lines.forEach((line, index) => {
    const state = index === from
      ? 'dragged'
      : from < to && index > from && index <= to
      ? 'up'
      : to < from && index >= to && index < from
      ? 'down'
      : undefined;

    line.toggleAttribute('data-drag', state !== undefined);

    if (state !== undefined) {
      line.setAttribute('data-drag', state);
    }

    line.style.translate = state === 'dragged'
      ? `0 ${offset}px`
      : state === 'up'
      ? `0 ${-height}px`
      : state === 'down'
      ? `0 ${height}px`
      : '';
  });
}

function clearDrag(lines: readonly HTMLElement[]): void {
  for (const line of lines) {
    line.removeAttribute('data-drag');
    line.style.translate = '';
  }
}

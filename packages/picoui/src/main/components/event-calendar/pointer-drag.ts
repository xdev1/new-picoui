export type { DragHandlers };
export { PointerDrag };

// So far (in px) the pointer moves before a press is a drag, and so long (in ms) a finger rests before it drags:
// before that it scrolls.
const DRAG_DISTANCE = 4;
const TOUCH_DELAY = 350;

// So near (in px) an edge of the scrolled area the area scrolls, and so far per frame.
const EDGE = 28;
const SCROLL_STEP = 8;

/** What a drag does: at each place of the pointer, and at its end. */
type DragHandlers = {
  move(x: number, y: number): void;
  /** The pointer went up: after a drag, or a press that was none. */
  end(dragged: boolean): void;
  cancel(): void;
  /** The area that scrolls when the pointer is at its edge. */
  scroller(): HTMLElement | null;
};

/** One press of the pointer, from down to up: a drag, or a press alone. A second one ends the first. */
class PointerDrag {
  #ending: AbortController | undefined;

  #cancel: (() => void) | undefined;

  /** Whether the pointer drags now. */
  dragging = false;

  start(down: PointerEvent, handlers: DragHandlers): void {
    this.cancel();

    const target = down.target as HTMLElement;
    const view = target.ownerDocument.defaultView!;
    const ending = new AbortController();
    const { signal } = ending;
    const isTouch = down.pointerType === 'touch';
    let timer: ReturnType<typeof setTimeout> | undefined;
    let frame = 0;
    let x = down.clientX;
    let y = down.clientY;

    const finish = () => {
      clearTimeout(timer);
      view.cancelAnimationFrame(frame);
      ending.abort();
      this.dragging = false;
      this.#ending = undefined;
      this.#cancel = undefined;
    };

    const cancel = () => {
      finish();
      handlers.cancel();
    };

    // Scrolls while the pointer is at an edge, also while it rests there.
    const scroll = () => {
      const scroller = handlers.scroller();

      if (scroller !== null) {
        const rect = scroller.getBoundingClientRect();
        const step = y < rect.top + EDGE ? -SCROLL_STEP : y > rect.bottom - EDGE ? SCROLL_STEP : 0;
        const before = scroller.scrollTop;

        scroller.scrollTop += step;

        if (scroller.scrollTop !== before) {
          handlers.move(x, y);
        }
      }

      frame = view.requestAnimationFrame(scroll);
    };

    const begin = () => {
      this.dragging = true;
      handlers.move(x, y);
      frame = view.requestAnimationFrame(scroll);
    };

    this.#ending = ending;
    this.#cancel = cancel;

    view.addEventListener('pointermove', (event) => {
      if (event.pointerId !== down.pointerId) {
        return;
      }

      x = event.clientX;
      y = event.clientY;

      if (this.dragging) {
        handlers.move(x, y);
      } else if (Math.hypot(x - down.clientX, y - down.clientY) >= DRAG_DISTANCE) {
        // A finger that moves at once scrolls.
        if (isTouch) {
          cancel();
        } else {
          begin();
        }
      }
    }, { signal });

    view.addEventListener('pointerup', (event) => {
      if (event.pointerId === down.pointerId) {
        const { dragging } = this;

        finish();
        handlers.end(dragging);
      }
    }, { signal });

    view.addEventListener('pointercancel', (event) => {
      if (event.pointerId === down.pointerId) {
        cancel();
      }
    }, { signal });

    // Escape gives up the drag, and nothing else (a dialog around the calendar stays open).
    view.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && this.dragging) {
        event.preventDefault();
        event.stopPropagation();
        cancel();
      }
    }, { signal, capture: true });

    if (isTouch) {
      timer = setTimeout(begin, TOUCH_DELAY);

      // On the pressed element itself: a render may take it out of the page, and its touches still go to it.
      target.addEventListener('touchmove', (event) => {
        if (this.dragging) {
          event.preventDefault();
        }
      }, { signal, passive: false });
      target.addEventListener('contextmenu', (event) => event.preventDefault(), { signal });
    }
  }

  cancel(): void {
    if (this.#ending !== undefined) {
      this.#cancel?.();
    }
  }
}

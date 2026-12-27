export type { TileDragOptions };
export { movedTo, TileDrag };

/** How far a mouse moves before its press is a drag, in pixels. */
const DRAG_DISTANCE = 6;

/** How long a finger rests before its press is a drag, in milliseconds; moved before that, it scrolls. */
const TOUCH_REST = 350;

/** How far a finger may move while it rests, in pixels. */
const TOUCH_SLACK = 10;

type TileDragOptions = {
  /** The tiles that can be moved, in the order shown. */
  tiles(): HTMLElement[];
  /** A tile was dropped at another place: its index before and after, among the tiles. */
  moved(from: number, to: number): void;
};

type Press = {
  pointerId: number;
  touch: boolean;
  x: number;
  y: number;
  tile: HTMLElement;
  timer: ReturnType<typeof setTimeout> | undefined;
  /** The drag itself, once the press is one: the tiles, the box of each place, and where the tile is from and at. */
  drag: { tiles: HTMLElement[]; boxes: DOMRect[]; from: number; to: number } | undefined;
};

/** A list with the entry at `from` moved to `to`. */
function movedTo<T>(list: readonly T[], from: number, to: number): T[] {
  const result = [...list];

  result.splice(to, 0, ...result.splice(from, 1));

  return result;
}

/**
 * Moving tiles of one size by dragging: a tile follows the pointer, the others make room, and the drop tells where
 * it went. The tiles stay where they are in the DOM meanwhile: each is moved by a transform to the place it would
 * have, so nothing renders during a drag. A mouse drags after a few pixels, a finger after a short rest (before
 * that it scrolls). Escape gives a drag up.
 */
class TileDrag {
  readonly #options: TileDragOptions;

  #press: Press | undefined;

  constructor(options: TileDragOptions) {
    this.#options = options;
  }

  /** Whether a tile is being dragged. */
  get active(): boolean {
    return this.#press?.drag !== undefined;
  }

  /** A press on a tile: the start of a drag, perhaps. Not one on a control in the tile. */
  readonly pressed = (event: PointerEvent): void => {
    const tile = event.currentTarget as HTMLElement;
    const onControl = event.composedPath().some((target) =>
      target instanceof Element && target !== tile && target.matches('ui-button, button, a, input')
    );

    if (event.button !== 0 || onControl || this.#press !== undefined || this.#options.tiles().length < 2) {
      return;
    }

    const touch = event.pointerType === 'touch';
    const press: Press = {
      pointerId: event.pointerId,
      touch,
      x: event.clientX,
      y: event.clientY,
      tile,
      timer: touch ? setTimeout(() => this.#start(press), TOUCH_REST) : undefined,
      drag: undefined,
    };

    this.#press = press;
    tile.setPointerCapture(event.pointerId);
  };

  readonly moved = (event: PointerEvent): void => {
    const press = this.#press;

    if (press === undefined || event.pointerId !== press.pointerId) {
      return;
    }

    const x = event.clientX - press.x;
    const y = event.clientY - press.y;

    if (press.drag === undefined) {
      const distance = Math.hypot(x, y);

      if (press.touch && distance > TOUCH_SLACK) {
        // The finger scrolls.
        this.#end();
      } else if (!press.touch && distance > DRAG_DISTANCE) {
        this.#start(press);
      }
    }

    const { drag } = press;

    if (drag === undefined) {
      return;
    }

    press.tile.style.transform = `translate(${x}px, ${y}px)`;

    // The place whose middle is nearest to the pointer.
    const distances = drag.boxes.map((box) =>
      Math.hypot(event.clientX - (box.left + box.width / 2), event.clientY - (box.top + box.height / 2))
    );

    drag.to = distances.indexOf(Math.min(...distances));

    // Every other tile at the place it has with the dragged one there.
    const places = movedTo(drag.tiles, drag.from, drag.to);

    for (const [index, tile] of drag.tiles.entries()) {
      const box = drag.boxes[index];
      const place = drag.boxes[places.indexOf(tile)];

      if (tile !== press.tile && box !== undefined && place !== undefined) {
        tile.style.transform = `translate(${place.left - box.left}px, ${place.top - box.top}px)`;
      }
    }
  };

  /** The press is over: a drag drops its tile. */
  readonly released = (event: PointerEvent): void => {
    const press = this.#press;

    if (press === undefined || event.pointerId !== press.pointerId) {
      return;
    }

    const { drag } = press;

    this.#end();

    if (drag !== undefined && drag.to !== drag.from) {
      this.#options.moved(drag.from, drag.to);
    }
  };

  /** The browser took the pointer away, or the user gave up: nothing moves. */
  readonly canceled = (): void => {
    this.#end();
  };

  /** A finger that drags does not scroll: for a `touchmove` listener that is not passive. */
  readonly touchMoved = (event: TouchEvent): void => {
    if (this.active) {
      event.preventDefault();
    }
  };

  /** A finger's long press opens no context menu while it may become a drag. */
  readonly contextMenu = (event: Event): void => {
    if (this.#press?.touch) {
      event.preventDefault();
    }
  };

  #start(press: Press): void {
    const tiles = this.#options.tiles();
    const from = tiles.indexOf(press.tile);

    if (this.#press !== press || from < 0) {
      return;
    }

    press.drag = { tiles, boxes: tiles.map((tile) => tile.getBoundingClientRect()), from, to: from };
    press.tile.toggleAttribute('data-dragging', true);

    for (const tile of tiles) {
      tile.toggleAttribute('data-sorting', true);
    }
  }

  #end(): void {
    const press = this.#press;

    if (press === undefined) {
      return;
    }

    clearTimeout(press.timer);
    this.#press = undefined;

    if (press.tile.hasPointerCapture(press.pointerId)) {
      press.tile.releasePointerCapture(press.pointerId);
    }

    for (const tile of press.drag?.tiles ?? []) {
      tile.removeAttribute('data-sorting');
      tile.removeAttribute('data-dragging');
      tile.style.transform = '';
    }
  }
}

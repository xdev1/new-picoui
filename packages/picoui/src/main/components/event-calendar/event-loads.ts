import type { CalendarEvent, CalendarEventLoader, CalendarRange } from '../../index.js';

export { EventLoads };

/** The events `load` gives for the days shown: one request at a time, an older one aborted. */
class EventLoads {
  readonly #onChange: () => void;

  #load: CalendarEventLoader | null = null;

  #range = '';

  #request: AbortController | undefined;

  /** What was loaded last; it stays until the next answer. */
  events: readonly CalendarEvent[] = [];

  failed = false;

  constructor(onChange: () => void) {
    this.#onChange = onChange;
  }

  get loading(): boolean {
    return this.#request !== undefined;
  }

  /** Loads when the source or the days are others than before. */
  sync(load: CalendarEventLoader | null, range: CalendarRange): void {
    const key = `${range.start} ${range.end}`;

    if (load !== this.#load || key !== this.#range) {
      if (load !== this.#load) {
        this.events = [];
      }

      this.#load = load;
      this.#range = key;
      void this.#fetch(range);
    }
  }

  /** Forgets what was loaded for: the next `sync` loads again. */
  invalidate(): void {
    this.#range = '';
  }

  abort(): void {
    this.#request?.abort();
    this.#request = undefined;
  }

  async #fetch(range: CalendarRange): Promise<void> {
    this.abort();
    this.failed = false;

    if (this.#load === null) {
      return;
    }

    const request = new AbortController();
    let events: readonly CalendarEvent[] | undefined;

    this.#request = request;

    try {
      events = await this.#load(range, request.signal);
    } catch (error) {
      // An aborted request's error is expected; any other is the developer's to see.
      if (!request.signal.aborted) {
        console.error(error);
      }
    }

    if (this.#request === request) {
      this.#request = undefined;
      this.failed = events === undefined;
      this.events = events ?? [];
      this.#onChange();
    }
  }
}

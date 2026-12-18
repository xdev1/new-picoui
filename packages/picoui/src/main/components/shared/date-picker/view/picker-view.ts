import type { CalendarSystem } from '../calendar/calendar-system.js';
import type { PickerModel } from '../model/picker-model.js';
import type { Localizer } from '../texts/localizer.js';
import { classNames, html } from './html.js';
import { renderSheets } from './render-sheets.js';
import type { TimeRowsContext } from './time-rows.js';
import { listenToTimeRows, renderTimeRows } from './time-rows.js';
import { updateDom } from './update-dom.js';

export type { PickerViewParts };
export { PickerView };

type PickerViewParts = Readonly<{
  model: PickerModel;
  calendar: CalendarSystem;
  localizer: Localizer;
  // Runs an action of the user: the picker renders again, and the app hears of a new value.
  perform: (action: () => void) => void;
  requestRender: () => void;
}>;

const CELL_SELECTOR = '[role="gridcell"][data-date]';
const TAB_STOP_SELECTOR = '[role="gridcell"][tabindex="0"]';

// What the model says, as markup, and the user's actions on it, told to the model. The markup is the same in the
// browser and on the server (`renderToString`). In the browser it is updated in place, and its events are handled on
// the element around it: the markup changes, the listeners stay.
class PickerView {
  readonly #model: PickerModel;
  readonly #calendar: CalendarSystem;
  readonly #localizer: Localizer;
  readonly #perform: (action: () => void) => void;
  readonly #requestRender: () => void;

  constructor(parts: PickerViewParts) {
    this.#model = parts.model;
    this.#calendar = parts.calendar;
    this.#localizer = parts.localizer;
    this.#perform = parts.perform;
    this.#requestRender = parts.requestRender;
  }

  // The sheets, below them the time rows of a mode with times, and a live region that names the sheets: a screen
  // reader announces it when they change.
  renderToString(): string {
    const model = this.#model;
    const { view, mode, properties } = model;
    const sheets = model.sheets();

    const sheetsMarkup = view === null ? null : renderSheets(sheets, {
      view,
      text: this.#localizer.text,
      accentuateHeader: properties.accentuateHeader,
      highlightToday: properties.highlightCurrent,
      multiselectable: mode.count !== 'single',
      titlesLeadUp: model.parentView !== null,
      rowsAreWeeks: mode.unit === 'week' && view === 'month',
      tabStop: model.tabStop(sheets),
      cellState: (cell) => model.cellState(cell.date),
    });

    const timesMarkup = mode.withTime ? renderTimeRows(this.#timeRowsContext) : null;
    const sheetTitles = sheets.map((sheet) => sheet.title).join(', ');

    return html`<div class="${
      classNames({ picker: true, 'picker--times-only': view === null })
    }">${sheetsMarkup}${timesMarkup}</div><div class="live" aria-live="polite" aria-atomic="true">${sheetTitles}</div>`
      .text;
  }

  // Into `base`, in place. While a cell has the focus, it goes on to the grid's tab stop: the cell the keyboard moved
  // to, also on another sheet.
  render(base: HTMLElement): void {
    const root = base.getRootNode() as Document | ShadowRoot;
    const cellHasFocus = root.activeElement?.matches(CELL_SELECTOR) ?? false;

    updateDom(base, this.renderToString());

    if (cellHasFocus) {
      base.querySelector<HTMLElement>(TAB_STOP_SELECTOR)?.focus();
    }
  }

  // The user's actions in `base`, until `signal` ends them.
  listen(base: HTMLElement, signal: AbortSignal): void {
    base.addEventListener('click', (event) => this.#onClick(event), { signal });
    base.addEventListener('keydown', (event) => this.#onKeyDown(event), { signal });
    base.addEventListener('focusin', (event) => this.#onFocusIn(event), { signal });
    base.addEventListener('pointerover', (event) => this.#onPointerOver(event), { signal });
    base.addEventListener('pointerleave', () => this.#proposeRangeEnd(null), { signal });
    listenToTimeRows(base, signal, this.#timeRowsContext);
  }

  get #timeRowsContext(): TimeRowsContext {
    return { model: this.#model, calendar: this.#calendar, localizer: this.#localizer, perform: this.#perform };
  }

  #onClick(event: Event): void {
    const model = this.#model;
    const element = closest(event, '[data-action]');

    switch (element?.dataset['action']) {
      case 'previous':
        return this.#perform(() => model.showPrevious());
      case 'next':
        return this.#perform(() => model.showNext());
      case 'parent':
        return this.#perform(() => model.showParentView(Number(element?.dataset['sheet'])));
      case 'cell':
        return this.#perform(() => model.chooseCell(this.#dateOf(element)));
    }
  }

  // The keys of the grid: Enter and Space choose the cell, the others move the keyboard's cell.
  #onKeyDown(event: KeyboardEvent): void {
    const model = this.#model;
    const cell = closest(event, CELL_SELECTOR);

    if (cell === null || event.altKey || event.ctrlKey || event.metaKey) {
      return;
    }

    const date = this.#dateOf(cell);
    const rightToLeft = getComputedStyle(cell).direction === 'rtl';

    this.#perform(() => {
      if (event.key === 'Enter' || event.key === ' ') {
        model.chooseCell(date);
        event.preventDefault();
      } else if (model.pressKey(date, event.key, { shiftKey: event.shiftKey, rightToLeft })) {
        event.preventDefault();
      }
    });
  }

  // A cell with the focus is the keyboard's (a click gives it the focus too), and so the tab stop.
  #onFocusIn(event: Event): void {
    const cell = closest(event, CELL_SELECTOR);

    if (cell !== null) {
      this.#perform(() => this.#model.activate(this.#dateOf(cell)));
    }
  }

  #onPointerOver(event: Event): void {
    const cell = closest(event, '[data-action="cell"]');

    this.#proposeRangeEnd(cell === null ? null : this.#dateOf(cell));
  }

  #proposeRangeEnd(date: Temporal.PlainDate | null): void {
    if (this.#model.proposeRangeEnd(date)) {
      this.#requestRender();
    }
  }

  // The date of a cell, in the calendar (`data-date` has it as ISO 8601 text).
  #dateOf(cell: HTMLElement | null | undefined): Temporal.PlainDate {
    return Temporal.PlainDate.from(cell?.dataset['date'] ?? '').withCalendar(this.#calendar.id);
  }
}

// The element an event happened in (or inside of) that matches a selector, or `null`.
function closest(event: Event, selector: string): HTMLElement | null {
  return event.target instanceof Element ? event.target.closest<HTMLElement>(selector) : null;
}

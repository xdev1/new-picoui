import type { Calendar, CalendarItem, CalendarSheet } from '../core/calendar.js';
import type { CalendarView, View } from '../core/selection-modes.js';
import { CALENDAR_VIEW_ORDER, SELECTION_MODES } from '../core/selection-modes.js';
import { keyOf, positionOfKey } from '../core/value.js';
import type { DatePickerCalendarSize, DatePickerSelectionMode, DatePickerTextKey } from '../index.js';
import { restoreFocus, saveFocus } from './focus.js';
import type { HtmlText } from './html.js';
import { html } from './html.js';
import { keyMove } from './keyboard.js';
import type { Position } from './positions.js';
import { itemsOf, positionId } from './positions.js';
import { isInRange, Selection } from './selection.js';
import type { CellState } from './sheets.js';
import { renderSheets } from './sheets.js';
import { TimeInput } from './time-input.js';

export type { DatePickerViewProps };
export { DatePickerView };

// What the view reads on every render.
type DatePickerViewProps = {
  selectionMode: DatePickerSelectionMode;
  accentuateHeader: boolean;
  showWeekNumbers: boolean;
  // The sheets shown: `maxSheetCount`, or fewer where they do not fit.
  sheetCount: number;
  calendarSize: DatePickerCalendarSize;
  highlightCurrent: boolean;
  highlightWeekends: boolean;
  disableWeekends: boolean;
  enableCenturyView: boolean;
  // The step of the minutes' arrow keys: 15 for quarter hours, 60 to keep the minutes at 00.
  minuteStep: number;
  minDate: Temporal.PlainDate | null;
  maxDate: Temporal.PlainDate | null;
};

type DatePickerViewParams = {
  calendar: Calendar;
  getLocale: () => string;
  getText: (key: DatePickerTextKey) => string;
  getProps: () => DatePickerViewProps;
  requestUpdate: () => void;
  // A change by the user (not by `setValue`).
  onChange: () => void;
};

// The picker: what is shown (the view, its position, the sheets) and how the user moves in it. What is chosen is the
// `Selection`, the times are rendered by the `TimeInput`, the sheets by `renderSheets`. Rendered as HTML (the same for
// the browser and the server): a render replaces the target's markup; the events are handled on the target.
class DatePickerView {
  readonly #calendar: Calendar;
  readonly #getText: (key: DatePickerTextKey) => string;
  readonly #getProps: () => DatePickerViewProps;
  readonly #requestUpdate: () => void;
  readonly #onChange: () => void;
  readonly #selection: Selection;
  readonly #timeInput: TimeInput;

  // The position of the first sheet, the month from 1.
  #year = 0;
  #month = 1;
  #view: View = 'month';
  // The sheets side by side (`sheetCount`), the first at `#year` and `#month`; none in a time mode.
  #sheets: CalendarSheet[] = [];
  // The items without a cell of their own (see `#hideAdjacentItems`).
  #hiddenItems = new WeakSet<CalendarItem>();
  // The cell under the pointer (its `positionId`): its fill joins the selection's (and previews a range).
  #hoveredId: string | null = null;
  // The cell the keyboard is on (its `positionId`): the grid's tab stop while it is on the sheets.
  #activeId: string | null = null;
  readonly #listeningTo = new WeakSet<HTMLElement>();

  constructor(params: DatePickerViewParams) {
    this.#calendar = params.calendar;
    this.#getText = params.getText;
    this.#getProps = params.getProps;
    this.#requestUpdate = params.requestUpdate;
    this.#onChange = params.onChange;
    this.#selection = new Selection(this.#getProps().selectionMode);
    this.#view = SELECTION_MODES[this.#selection.mode].initialView;

    this.#timeInput = new TimeInput({
      selection: this.#selection,
      getLocale: params.getLocale,
      getText: params.getText,
      getMinuteStep: () => this.#getProps().minuteStep,
      getDateOfTime: (slot) => {
        const key = this.#selection.keyOfTime(slot);

        return key === undefined || !/^\d{4}-\d{2}-\d{2}$/.test(key)
          ? null
          : this.#calendar.formatDate(Temporal.PlainDate.from(key));
      },
      onChange: () => this.#changed(),
    });

    this.#showToday();
  }

  // Replaces the picker's markup. The live region stays, so a change of the sheets is announced; the focused element
  // keeps its focus (a digit box also its selection and its typed text).
  render(target: HTMLElement): void {
    this.#listen(target);

    const saved = saveFocus(target, this.#timeInput.draft);
    const markup = this.#render();
    // The children, not `:scope >`: some DOMs do not match it inside a shadow root.
    const [content, live] = target.children;

    if (!content?.classList.contains('cal-content') || !live?.classList.contains('cal-live')) {
      target.innerHTML = this.#wrap(markup).text;
    } else {
      content.innerHTML = markup.text;

      if (live.textContent !== this.#liveText()) {
        live.textContent = this.#liveText();
      }
    }

    restoreFocus(target, saved);
  }

  // The same markup, without a DOM (server-side rendering).
  renderToString(): string {
    return this.#wrap(this.#render()).text;
  }

  getValue(): string {
    this.#syncSelectionMode();

    return this.#selection.getValue();
  }

  // The view shows the first key's sheet.
  setValue(value: string): void {
    this.#syncSelectionMode();
    this.#selection.setValue(value);

    const first = this.#selection.keys[0];

    if (first !== undefined) {
      const { year, month } = positionOfKey(first);

      this.#year = year;
      this.#month = month ?? this.#month;
    }

    this.#requestUpdate();
  }

  resetView(): void {
    this.#showToday();
    this.#setView(SELECTION_MODES[this.#selection.mode].initialView);
  }

  #wrap(markup: HtmlText): HtmlText {
    return html`<div class="cal-content">${markup}</div><div class="cal-live" aria-live="polite" aria-atomic="true">${this.#liveText()}</div>`;
  }

  // The sheets' names, announced when they change; none in a time mode.
  #liveText(): string {
    return this.#sheets.map((sheet) => sheet.name).join(', ');
  }

  #showToday(): void {
    const today = this.#calendar.today();

    this.#year = today.year;
    this.#month = today.month;
  }

  // A new selection mode starts empty, in its own first view. No `onChange`: the app changed the mode itself.
  #syncSelectionMode(): void {
    const mode = this.#getProps().selectionMode;

    if (this.#selection.setMode(mode)) {
      this.#hoveredId = null;
      this.#view = SELECTION_MODES[mode].initialView;
    }
  }

  #keyOf(item: CalendarItem): string {
    return keyOf(item, SELECTION_MODES[this.#selection.mode].unit);
  }

  #changed(): void {
    this.#requestUpdate();
    this.#onChange();
  }

  // --- Rendering

  #render(): HtmlText {
    this.#syncSelectionMode();

    const props = this.#getProps();

    this.#sheets = Array.from({ length: props.sheetCount }, (_, offset) => {
      const { year, month } = this.#sheetPosition(offset);

      return this.#sheetAt(year, month);
    }).filter((sheet) => sheet !== null);

    this.#hideAdjacentItems(props);

    if (this.#view === 'time') {
      return html`<div class="cal-base cal-view--time">${this.#timeInput.render()}</div>`;
    }

    const { kind, selectType } = SELECTION_MODES[this.#selection.mode];
    const tabStop = this.#tabStop();
    const cellState = this.#cellStates();

    return html`<div class="cal-base cal-view--${this.#view}">${
      renderSheets(this.#sheets, {
        getText: this.#getText,
        accentuateHeader: props.accentuateHeader,
        highlightCurrent: props.highlightCurrent,
        multiselectable: selectType !== 'single',
        parentViewDisabled: this.#view === 'century' || (this.#view === 'decade' && !props.enableCenturyView),
        isTabStop: (item) => positionId(item) === tabStop,
        isShown: (item) => this.#isShown(item),
        cellState,
      })
    }${kind === 'calendar' ? null : this.#timeInput.render()}</div>`;
  }

  // The sheet of the view at a position, shown or not (the keyboard asks one not shown whether an item is enabled).
  #sheetAt(year: number, month: number): CalendarSheet | null {
    const props = this.#getProps();
    const { unit } = SELECTION_MODES[props.selectionMode];
    const at = { year, minDate: props.minDate, maxDate: props.maxDate };

    switch (this.#view) {
      case 'month':
        return this.#calendar.getMonthSheet({
          ...at,
          month,
          showWeekNumbers: props.showWeekNumbers,
          highlightWeekends: props.highlightWeekends,
          disableWeekends: props.disableWeekends,
          selectWeeks: unit === 'week',
          calendarSize: props.calendarSize,
        });
      case 'year':
        return this.#calendar.getYearSheet({ ...at, selectQuarters: unit === 'quarter' });
      case 'decade':
        return this.#calendar.getDecadeSheet(at);
      case 'century':
        return this.#calendar.getCenturySheet(at);
      default:
        return null;
    }
  }

  // The position of the sheet `offset` sheets after the first in the view.
  #sheetPosition(offset: number): { year: number; month: number } {
    if (this.#view === 'month') {
      const { year, month } = Temporal.PlainYearMonth.from({ year: this.#year, month: this.#month }).add({
        months: offset,
      });

      return { year, month };
    }

    const years = this.#view === 'decade' ? 10 : this.#view === 'century' ? 100 : 1;

    return { year: this.#year + offset * years, month: this.#month };
  }

  // The adjacent items (of the months, years, decades before and after a sheet's own) are empty in the 'minimal' size,
  // and between two sheets, where the neighbouring sheet shows them (no item twice); the outer edges keep them.
  #hideAdjacentItems(props: DatePickerViewProps): void {
    this.#hiddenItems = new WeakSet();

    this.#sheets.forEach((sheet, index) => {
      const own = sheet.items.find((item) => !item.adjacent);

      for (const item of sheet.items) {
        const before = own !== undefined && positionId(item) < positionId(own);
        const neighbourShowsIt = before ? index > 0 : index < this.#sheets.length - 1;

        if (item.adjacent && (props.calendarSize === 'minimal' || neighbourShowsIt)) {
          this.#hiddenItems.add(item);
        }
      }
    });
  }

  #isShown(item: CalendarItem): boolean {
    return !this.#hiddenItems.has(item);
  }

  // The one cell in the tab order of all sheets (its `positionId`), never a disabled one unless every one is: the
  // keyboard's, else the first selected, else the one of the sheet the user came from (the month in the year view),
  // else today's, else the first enabled.
  #tabStop(): string | null {
    const items = itemsOf(this.#sheets).filter((item) => this.#isShown(item));
    const enabled = items.filter((item) => !item.disabled);

    const found = enabled.find((item) => positionId(item) === this.#activeId)
      ?? enabled.find((item) => this.#selection.has(this.#keyOf(item)))
      ?? enabled.find((item) => this.#isViewPosition(item))
      ?? enabled.find((item) => item.current)
      ?? enabled[0]
      ?? items[0];

    return found === undefined ? null : positionId(found);
  }

  // Whether an item of a view above the days holds the sheets' position (`#year`, `#month`).
  #isViewPosition(item: CalendarItem): boolean {
    const months = SELECTION_MODES[this.#selection.mode].unit === 'quarter' ? 3 : 1;

    return item.type === 'month'
      ? item.year === this.#year && item.month <= this.#month && this.#month < item.month + months
      : item.type === 'year'
      ? item.year === this.#year
      : item.type === 'decade' && item.year <= this.#year && this.#year < item.year + 10;
  }

  // How each cell is painted, from the selection and the hovered cell (once per render).
  #cellStates(): (item: CalendarItem) => CellState {
    const hovered = itemsOf(this.#sheets).find((item) => positionId(item) === this.#hoveredId && !item.disabled);
    const ranges = this.#selection.ranges(hovered === undefined ? null : this.#keyOf(hovered));

    return (item) => {
      const key = this.#keyOf(item);
      const selected = this.#selection.has(key);
      const inRange = isInRange(key, ranges.selected);
      const inPendingRange = isInRange(key, ranges.pending);

      return { selected, inRange, inPendingRange, filled: item === hovered || selected || inRange || inPendingRange };
    };
  }

  // --- Navigation

  #setView(view: View): void {
    // The sheets change under the pointer: `mouseover` comes only with the next move.
    this.#hoveredId = null;
    this.#view = view;
    this.#requestUpdate();
  }

  #moveSheets(position: { year: number; month?: number } | null | undefined): void {
    if (position) {
      this.#year = position.year;
      this.#month = position.month ?? this.#month;
      this.#setView(this.#view);
    }
  }

  // By one sheet, also when several are shown; the last one says whether there is one more.
  #onNextClick(): void {
    this.#moveSheets(this.#sheets.at(-1)?.next ? this.#sheets[0]?.next : null);
  }

  #onPreviousClick(): void {
    this.#moveSheets(this.#sheets[0]?.previous);
  }

  // Up a view, from the sheet whose title it is.
  #onTitleClick(sheetIndex: number): void {
    const index = CALENDAR_VIEW_ORDER.indexOf(this.#view as CalendarView);
    const parent = index < 0 ? undefined : CALENDAR_VIEW_ORDER[index + 1];

    if (parent !== undefined) {
      this.#startAtSheet(sheetIndex);
      this.#setView(parent);
    }
  }

  // The sheets start at the one `offset` sheets after the first.
  #startAtSheet(offset: number): void {
    const { year, month } = this.#sheetPosition(offset);

    this.#year = year;
    this.#month = month;
  }

  // Above the mode's own view, a click goes down a view; in it, it selects.
  #onItemClick(item: CalendarItem): void {
    if (this.#view !== SELECTION_MODES[this.#selection.mode].initialView) {
      const child = CALENDAR_VIEW_ORDER[CALENDAR_VIEW_ORDER.indexOf(this.#view as CalendarView) - 1];

      if (child !== undefined) {
        this.#year = item.year;
        this.#month = item.type === 'day' || item.type === 'month' ? item.month : this.#month;
        this.#setView(child);
      }

      return;
    }

    this.#selection.toggle(this.#keyOf(item));
    this.#changed();
  }

  #setHovered(id: string | null): void {
    if (this.#hoveredId !== id) {
      this.#hoveredId = id;
      this.#requestUpdate();
    }
  }

  // --- The keyboard (WAI-ARIA's date picker, `keyMove`); Enter and Space select.

  #onCellKey(event: KeyboardEvent, cell: HTMLElement): void {
    const sheet = this.#sheets[Number(cell.dataset['sheet'])];
    const index = Number(cell.dataset['index']);
    const item = sheet?.items[index];

    if (sheet === undefined || item === undefined || event.altKey || event.ctrlKey || event.metaKey) {
      return;
    }

    const target = keyMove(event, sheet, index, getComputedStyle(cell).direction === 'rtl', {
      isShown: (each) => this.#isShown(each),
      sheetAt: (year, month) => this.#sheetAt(year, month),
      quarters: SELECTION_MODES[this.#selection.mode].unit === 'quarter',
    });

    if (target !== undefined) {
      event.preventDefault();
      this.#moveTo(target);
    } else if ((event.key === 'Enter' || event.key === ' ') && !item.disabled) {
      event.preventDefault();
      this.#onItemClick(item);
    }
  }

  // Off the sheets, they follow by as few sheets as needed: the target is then on the first sheet (going back) or the
  // last (going on). Not past the min. or max. (no `previous`, `next`).
  #moveTo(target: Position): void {
    const id = positionId(target);
    const items = itemsOf(this.#sheets);

    if (!items.some((item) => this.#isShown(item) && positionId(item) === id)) {
      const first = items.find((item) => !item.adjacent) ?? items[0];
      const before = first !== undefined && id < positionId(first);

      if ((before ? this.#sheets[0]?.previous : this.#sheets.at(-1)?.next) == null) {
        return;
      }

      this.#year = target.year;
      this.#month = target.month ?? this.#month;

      if (!before) {
        this.#startAtSheet(1 - this.#sheets.length);
      }

      this.#hoveredId = null;
    }

    this.#activeId = id;
    this.#requestUpdate();
  }

  // --- Events

  // One listener per kind of event on the target, for every render: each render replaces the markup, the listeners
  // stay. The elements say what they are by `data-action` (and `data-sheet`, `data-index`); the time rows have their
  // own (`TimeInput`).
  #listen(target: HTMLElement): void {
    if (this.#listeningTo.has(target)) {
      return;
    }

    this.#listeningTo.add(target);
    this.#timeInput.listen(target);

    target.addEventListener('click', (event) => {
      const element = closest(event, '[data-action]');
      const action = element?.dataset['action'];

      if (action === 'previous') {
        this.#onPreviousClick();
      } else if (action === 'next') {
        this.#onNextClick();
      } else if (action === 'parent') {
        this.#onTitleClick(Number(element?.dataset['sheet']));
      } else if (action === 'item') {
        const item = this.#itemOf(element);

        if (item !== undefined) {
          this.#onItemClick(item);
        }
      }
    });

    // `mouseover` bubbles: the cell under the pointer, or none (a gap, a disabled cell, the header).
    target.addEventListener('mouseover', (event) => {
      const item = this.#itemOf(closest(event, '[data-action="item"]'));

      this.#setHovered(item === undefined ? null : positionId(item));
    });

    target.addEventListener('mouseleave', () => this.#setHovered(null));

    // A focused cell is the keyboard's (a click focuses it too), and the tab stop. Moved in place, not by a render: a
    // click focuses on mouse down, and a render then would replace the cell before the click (which would be lost).
    target.addEventListener('focusin', (event) => {
      const cell = closest(event, '[role="gridcell"][data-index]');
      const item = this.#itemOf(cell);

      if (cell !== null && item !== undefined && positionId(item) !== this.#activeId) {
        this.#activeId = positionId(item);

        for (const each of target.querySelectorAll<HTMLElement>('[role="gridcell"][tabindex="0"]')) {
          each.tabIndex = -1;
          delete each.dataset['focus'];
        }

        cell.tabIndex = 0;
        cell.dataset['focus'] = 'cell';
      }
    });

    target.addEventListener('keydown', (event) => {
      const cell = closest(event, '[role="gridcell"][data-index]');

      if (cell !== null) {
        this.#onCellKey(event, cell);
      }
    });
  }

  // The item of a cell (`data-sheet`, `data-index`).
  #itemOf(cell: HTMLElement | null | undefined): CalendarItem | undefined {
    return cell == null ? undefined : this.#sheets[Number(cell.dataset['sheet'])]?.items[Number(cell.dataset['index'])];
  }
}

// The element an event happened in (or inside of) that matches a selector, or `null`.
function closest(event: Event, selector: string): HTMLElement | null {
  return event.target instanceof Element ? event.target.closest<HTMLElement>(selector) : null;
}

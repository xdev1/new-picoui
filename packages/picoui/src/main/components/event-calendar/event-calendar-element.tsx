/** @jsxRuntime classic */
/** @jsx h */
/** @jsxFrag Fragment */

import type * as api from '../../api/elements/event-calendar/event-calendar-element.js';
import type {
  CalendarChangeDetail,
  CalendarCreateDetail,
  CalendarEvent,
  CalendarEventLoader,
  CalendarEventMenu,
  CalendarSelectDetail,
  EventCalendarView,
  MenuEntry,
} from '../../index.js';
import { ButtonElement } from '../button/button-element.js';
import { ContextMenuElement } from '../context-menu/context-menu-element.js';
import { DatePickerElement } from '../date-picker/date-picker-element.js';
import { MenuButtonElement } from '../menu-button/menu-button-element.js';
import { PopoverElement } from '../popover/popover-element.js';
import { RadioGroupElement } from '../radio-group/radio-group-element.js';
import { component, createHost } from '../shared/component.js';
import { isFilled } from '../shared/elements.js';
import { noteOpenPopover } from '../shared/open-popovers.js';
import { createRegistry } from '../shared/registry.js';
import { createLocalizer, localeOf } from '../shared/texts.js';
import type { VElement } from '../shared/vdom/types.js';
import { Fragment, h } from '../shared/vdom/vdom.js';
import type { PlacedEvent, ShownDays } from './dates.js';
import {
  createDetailOf,
  dayMinutesOf,
  isBefore,
  isDay,
  isTimeZone,
  MINUTES_PER_DAY,
  MINUTES_PER_HOUR,
  minutesBetween,
  movedEvent,
  placedEvent,
  resizedEvent,
  shownDays,
  steppedDate,
  weekInfoOf,
} from './dates.js';
import { EventLoads } from './event-loads.js';
import { colorStyle } from './event-parts.js';
import { formatsOf } from './formats.js';
import { isOnDay } from './layout.js';
import { DayEntries, ListView } from './list-view.js';
import { MonthView } from './month-view.js';
import { PointerDrag } from './pointer-drag.js';
import { eventCalendarStyles, LANE_HEIGHT, NUMBER_HEIGHT } from './styles.js';
import type { Hours } from './time-view.js';
import { TimeView } from './time-view.js';
import type { ViewContext } from './view-context.js';

export { EventCalendarElement };

// The id of the event the user is about to create: only while the pointer chooses its time.
const NEW_ID = 'ui-new-event';

// The time a day is scrolled to first, and where the keyboard's place is at first.
const FIRST_HOUR = 7;
const CURSOR_HOUR = 9;

// How many lines of events a week of the month has before it is measured, and at least.
const START_LANES = 3;
const LEAST_LANES = 2;

// So often (in ms) the line of the time moves.
const CLOCK_STEP = 30_000;

const allViews = ['month', 'week', 'day', 'list'] as const satisfies readonly EventCalendarView[];

const viewTexts = {
  month: 'calendarViewMonth',
  week: 'calendarViewWeek',
  day: 'calendarViewDay',
  list: 'calendarViewList',
} as const satisfies Record<EventCalendarView, string>;

const isView = (value: unknown): value is EventCalendarView => (allViews as readonly unknown[]).includes(value);

const buttonTag = createRegistry('event-calendar-button', () => class extends ButtonElement {});
const contextMenuTag = createRegistry('event-calendar-context-menu', () => class extends ContextMenuElement {});
const datePickerTag = createRegistry('event-calendar-date-picker', () => class extends DatePickerElement {});
const menuButtonTag = createRegistry('event-calendar-menu-button', () => class extends MenuButtonElement {});
const popoverTag = createRegistry('event-calendar-popover', () => class extends PopoverElement {});
const radioGroupTag = createRegistry('event-calendar-radio-group', () => class extends RadioGroupElement {});

// A place under the pointer: a day, and in the hours of a week or a day the minutes since its start.
type Target = { day: Temporal.PlainDate; minutes: number | null };

// What the pointer changes now: the event as it would be, and as it is (none: a new one).
type Draft = { placed: PlacedEvent; original: PlacedEvent | undefined };

const startOf = (day: Temporal.PlainDate, minutes = 0) => day.toPlainDateTime().add({ minutes });

/**
 * A calendar of events (`events`, `load`): a month, a week, a day or a list (`view`) around a day (`date`), with a
 * toolbar to move through time. A click on an event shows its details; with `editable` the user moves and resizes
 * events, with `creatable` a free time is chosen for a new one, both by the pointer and by the keyboard.
 *
 * The app registers it under a tag of its choice; its theme and texts come from the nearest `AppRootElement`:
 * ```html
 * <app-event-calendar view="week" editable></app-event-calendar>
 * ```
 * ```ts
 * calendar.events = [{ id: '1', title: 'Board meeting', start: '2026-12-23T14:00', end: '2026-12-23T15:30' }];
 * calendar.addEventListener('change', (event) => save(event.detail.event));
 * ```
 */
class EventCalendarElement extends component({
  props: {
    events: {
      type: Array,
      default: [] as readonly CalendarEvent[],
    },
    load: {
      type: Function,
      default: null as CalendarEventLoader | null,
    },
    eventMenu: {
      type: Function,
      default: null as CalendarEventMenu | null,
    },
    view: {
      type: String,
      default: 'month' as EventCalendarView,
      check: isView,
      attr: { reflected: true },
    },
    views: {
      type: Array,
      default: allViews as readonly EventCalendarView[],
      check: (views) => views.every(isView),
    },
    date: {
      type: String,
      default: '',
      check: (value) => value === '' || isDay(value),
      attr: { reflected: true },
    },
    selected: {
      type: String,
      default: '',
      attr: { reflected: true },
    },
    editable: {
      type: Boolean,
      default: false,
      attr: { reflected: true },
    },
    creatable: {
      type: Boolean,
      default: false,
      attr: { reflected: true },
    },
    dayStart: {
      type: Number,
      default: 0,
      check: (value) => Number.isInteger(value) && value >= 0 && value <= 23,
      attr: { reflected: true },
    },
    dayEnd: {
      type: Number,
      default: 24,
      check: (value) => Number.isInteger(value) && value >= 1 && value <= 24,
      attr: { reflected: true },
    },
    minuteStep: {
      type: Number,
      default: 30,
      check: (value) => Number.isInteger(value) && value >= 1 && MINUTES_PER_HOUR % value === 0,
      attr: { reflected: true },
    },
    hideWeekends: {
      type: Boolean,
      default: false,
      attr: { reflected: true },
    },
    showWeekNumbers: {
      type: Boolean,
      default: false,
      attr: { reflected: true },
    },
    timeZone: {
      type: String,
      default: '',
      check: (value) => value === '' || isTimeZone(value),
      attr: { reflected: true },
    },
    label: {
      type: String,
      default: '',
      attr: { reflected: true },
    },
  },
  styles: eventCalendarStyles,
  events: {
    select: {
      type: CustomEvent<CalendarSelectDetail>,
    },
    toggle: {
      type: Event,
    },
    create: {
      type: CustomEvent<CalendarCreateDetail>,
    },
    change: {
      type: CustomEvent<CalendarChangeDetail>,
    },
    viewchange: {
      type: Event,
    },
  },
}) implements api.EventCalendarElement {
  readonly #host = createHost(this, () => this.#render());

  readonly #loads = new EventLoads(() => this.#host.requestUpdate());

  readonly #drag = new PointerDrag();

  #draft: Draft | undefined;

  // Whether the last press was a drag: the click after it chooses nothing.
  #dragged = false;

  // The selected event when the pointer went down: a click on it closes its details, also where the press did so.
  #pressed = '';

  // The place (`data-place`) of the event the user chose: its details show there, not at another one of its bars.
  #origin = '';

  // The day whose events show in a popover, as they do not fit; `''`: none.
  #more = '';

  #pickerOpen = false;

  // The entries of the menu in the details, and whose they are: asked for once while they are open (new entries
  // would close an open submenu).
  #detailsMenu: { event: CalendarEvent; source: CalendarEventMenu; entries: readonly MenuEntry[] } | undefined;

  // The keyboard's place: a day, and in a week or a day a time of it.
  #cursor: Temporal.PlainDateTime | undefined;

  // The event with the tab stop, by its place; else the first one has it.
  #current = '';

  // What gets the focus after the next render.
  #focusNext: 'cursor' | { id: string } | undefined;

  #announcement = '';

  #maxLanes = START_LANES;

  // Whether the hours were scrolled to the morning since they show.
  #scrolled = false;

  // While the element itself opens or closes a popover: no news for the app.
  #syncing = false;

  // The popovers the browser is closing: left alone until it is done.
  readonly #closing = new Set<EventTarget>();

  constructor() {
    super();

    const resizes = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(() => this.#measure());
    let clock: ReturnType<typeof setInterval> | undefined;

    this.#host.addController({
      hostConnected: () => {
        clock = setInterval(() => this.#host.requestUpdate(), CLOCK_STEP);
        resizes?.observe(this);
      },
      hostDisconnected: () => {
        clearInterval(clock);
        resizes?.disconnect();
        this.#drag.cancel();
        this.#loads.abort();
        this.#loads.invalidate();
        this.#more = '';
        this.#scrolled = false;
        this.#closing.clear();
      },
      hostUpdated: () => this.#updated(),
    });
  }

  reload(): void {
    this.#loads.invalidate();
    this.#host.requestUpdate();
  }

  // --- What is shown ---

  get #zone(): string {
    return this.timeZone === '' ? Temporal.Now.timeZoneId() : this.timeZone;
  }

  get #locale(): string {
    return localeOf(this.#host.i18n);
  }

  #now(): Temporal.PlainDateTime {
    return Temporal.Now.plainDateTimeISO(this.#zone);
  }

  #date(): Temporal.PlainDate {
    return this.date === '' ? this.#now().toPlainDate() : Temporal.PlainDate.from(this.date);
  }

  #shown(): ShownDays {
    return shownDays(this.view, this.#date(), weekInfoOf(this.#locale), this.hideWeekends);
  }

  // Every event in its place, the dragged one where the pointer has it.
  #placed(): PlacedEvent[] {
    const zone = this.#zone;
    const draft = this.#draft;

    const placed = [...this.events, ...this.#loads.events]
      .map((event) => placedEvent(event, zone))
      .filter((each) => each !== undefined)
      .filter(({ event }) => event !== draft?.original?.event);

    return draft === undefined ? placed : [...placed, draft.placed];
  }

  #find(id: string): PlacedEvent | undefined {
    return this.#placed().find(({ event }) => event.id === id && event.background !== true);
  }

  // The hours a week or a day shows: the app's, and more where an event is outside them.
  #hours(shown: ShownDays, events: readonly PlacedEvent[]): Hours {
    const days = shown.weeks[0]!;
    let from = Math.min(this.dayStart, 23);
    let to = Math.max(this.dayEnd, from + 1);

    // Not for the dragged one: the hours would move under the pointer.
    for (const placed of events) {
      if (placed.long || placed === this.#draft?.placed) {
        continue;
      }

      for (const day of days.filter((each) => isOnDay(placed, each))) {
        const goesOn = isBefore(day, placed.lastDay) || !placed.end.toPlainDate().equals(day);

        from = isBefore(placed.firstDay, day) ? 0 : Math.min(from, placed.start.hour);
        to = goesOn ? 24 : Math.max(to, Math.ceil(dayMinutesOf(placed.end) / MINUTES_PER_HOUR));
      }
    }

    return { from, to };
  }

  // The keyboard's place, within what is shown.
  #cursorIn(shown: ShownDays, hours?: Hours): Temporal.PlainDateTime {
    const days = shown.weeks.flat();
    const today = this.#now().toPlainDate();
    const isShown = (day: Temporal.PlainDate) => days.some((each) => each.equals(day));

    const day = [this.#cursor?.toPlainDate(), today, this.#date()].find((each) => each !== undefined && isShown(each))
      ?? days[0]!;

    const minutes = this.#cursor === undefined ? CURSOR_HOUR * MINUTES_PER_HOUR : dayMinutesOf(this.#cursor);

    return startOf(
      day,
      hours === undefined
        ? minutes
        : Math.min(Math.max(minutes, hours.from * MINUTES_PER_HOUR), hours.to * MINUTES_PER_HOUR - this.minuteStep),
    );
  }

  // The user goes to another date or view.
  #go(date: Temporal.PlainDate, view: EventCalendarView = this.view): void {
    this.#more = '';
    this.date = date.toString();
    this.view = view;
    this.#announcement = formatsOf(this.#locale).title(view, date, this.#shown());
    this.dispatchEvent(new Event('viewchange'));
  }

  #step(step: 1 | -1): void {
    this.#go(steppedDate(this.view, this.#date(), step, weekInfoOf(this.#locale), this.hideWeekends));
  }

  // --- After a render ---

  #updated(): void {
    const root = this.shadowRoot!;

    this.#measure();
    this.#syncTabStops(root);
    this.#scrollToMorning(root);
    this.#syncPopover(root, '.day-popup', this.#more === '' ? null : root.querySelector(`[data-more="${this.#more}"]`));
    this.#syncPopover(root, '.details', this.selected === '' ? null : this.#anchorOf(this.selected));

    const focus = this.#focusNext;

    this.#focusNext = undefined;

    if (focus === 'cursor') {
      root.querySelector<HTMLElement>('.cursor, .cell[tabindex="0"]')?.focus();
    } else if (focus !== undefined) {
      this.#eventElements().find((element) => element.dataset['id'] === focus.id)?.focus();
    }
  }

  // How many lines of events a week of the month has room for.
  #measure(): void {
    const weeks = this.shadowRoot!.querySelector<HTMLElement>('.weeks');
    const week = weeks?.firstElementChild;

    if (weeks == null || week == null || weeks.clientHeight === 0) {
      return;
    }

    const em = Number.parseFloat(getComputedStyle(weeks).fontSize);
    const room = week.getBoundingClientRect().height / em - NUMBER_HEIGHT;
    const lanes = Math.max(LEAST_LANES, Math.floor(room / LANE_HEIGHT));

    if (lanes !== this.#maxLanes) {
      this.#maxLanes = lanes;
      this.#host.requestUpdate();
    }
  }

  // One tab stop among the events (not those of the popovers) and one among the month's days.
  #syncTabStops(root: ShadowRoot): void {
    const events = this.#eventElements();
    const current = events.find((element) => element.dataset['place'] === this.#current) ?? events[0];

    for (const element of events) {
      element.tabIndex = element === current ? 0 : -1;
    }

    const day = this.view === 'month' ? this.#cursorIn(this.#shown()).toPlainDate().toString() : '';

    for (const cell of root.querySelectorAll<HTMLElement>('.cell[role]')) {
      cell.tabIndex = cell.dataset['cell'] === day ? 0 : -1;
    }
  }

  #eventElements(): HTMLElement[] {
    return [...this.shadowRoot!.querySelectorAll<HTMLElement>('.body .event')];
  }

  #scrollToMorning(root: ShadowRoot): void {
    const scroller = this.view === 'week' || this.view === 'day'
      ? root.querySelector<HTMLElement>('.scroller')
      : null;

    if (scroller === null) {
      this.#scrolled = false;
    } else if (!this.#scrolled && scroller.clientHeight > 0) {
      const hours = scroller.querySelector<HTMLElement>('.hours')!;
      const from = Number(hours.dataset['from']);
      const to = Number(hours.dataset['to']);

      this.#scrolled = true;
      scroller.scrollTop = Math.max(0, FIRST_HOUR - from) * (hours.clientHeight / (to - from));
    }
  }

  // Where the details of an event show: at the bar or block the user chose, else its first one, else the "more" of
  // its day.
  #anchorOf(id: string): HTMLElement | null {
    const elements = [...this.shadowRoot!.querySelectorAll<HTMLElement>('.event')]
      .filter((element) => element.dataset['id'] === id);

    return elements.find((element) => element.dataset['place'] === this.#origin)
      ?? elements[0]
      ?? this.shadowRoot!.querySelector<HTMLElement>(`[data-more="${this.#find(id)?.firstDay}"]`);
  }

  // A popover as the state says: shown at its anchor (its source: so it is the implicit anchor, and one opened from
  // inside another popover leaves that one open), or hidden without one.
  #syncPopover(root: ShadowRoot, selector: string, anchor: HTMLElement | null): void {
    const popup = root.querySelector<HTMLElement & { anchor?: HTMLElement | undefined }>(selector);

    if (popup === null || typeof popup.showPopover !== 'function' || this.#closing.has(popup)) {
      return;
    }

    const isOpen = popup.matches(':popover-open');

    if (isOpen && popup.anchor === anchor) {
      return;
    }

    this.#syncing = true;

    try {
      if (isOpen) {
        popup.hidePopover();
      }

      if (anchor !== null && !this.#drag.dragging) {
        popup.showPopover({ source: anchor });
        noteOpenPopover(popup);
        popup.anchor = anchor;
      }
    } finally {
      this.#syncing = false;
    }
  }

  // The listeners of a popover the user may close (Escape, a press outside): the state follows at once, the popover
  // is synced with it again once it is closed.
  #closingProps(close: () => void) {
    return {
      onbeforetoggle: (event: ToggleEvent) => {
        if (event.newState === 'closed' && !this.#syncing) {
          this.#closing.add(event.currentTarget!);
          close();
        }
      },
      ontoggle: (event: ToggleEvent) => {
        if (this.#closing.delete(event.currentTarget!)) {
          this.#host.requestUpdate();
        }
      },
    };
  }

  // --- The user's choices ---

  #select(id: string, place: string): void {
    const detail: CalendarSelectDetail = { id };

    if (this.dispatchEvent(new CustomEvent('select', { detail, bubbles: true, composed: true, cancelable: true }))) {
      this.#origin = place;
      this.#setSelected(id);
    }
  }

  #setSelected(id: string): void {
    if (this.selected !== id) {
      this.selected = id;
      this.dispatchEvent(new Event('toggle'));
    }
  }

  #create(start: Temporal.PlainDateTime, end: Temporal.PlainDateTime, allDay: boolean): void {
    this.dispatchEvent(
      new CustomEvent<CalendarCreateDetail>('create', {
        detail: createDetailOf(start, end, allDay),
        bubbles: true,
        composed: true,
      }),
    );
  }

  // The user changed an event: shown so at once, unless the app cancels it.
  #change(previous: PlacedEvent, event: CalendarEvent): void {
    if (event.start === previous.event.start && event.end === previous.event.end) {
      return;
    }

    const detail: CalendarChangeDetail = { event, previous: previous.event };

    if (!this.dispatchEvent(new CustomEvent('change', { detail, bubbles: true, composed: true, cancelable: true }))) {
      return;
    }

    const replaced = (events: readonly CalendarEvent[]) =>
      events.map((each) => (each === previous.event ? event : each));

    // An app that set other events in its listener has said what shows.
    if (this.events.includes(previous.event)) {
      this.events = replaced(this.events);
    } else {
      this.#loads.events = replaced(this.#loads.events);
      this.#host.requestUpdate();
    }

    const placed = placedEvent(event, this.#zone);

    if (placed !== undefined) {
      this.#announcement = createLocalizer(this.#host.i18n)('calendarMoved', {
        title: event.title,
        time: formatsOf(this.#locale).when(placed),
      });
    }
  }

  #isEditable = ({ event }: PlacedEvent): boolean => this.editable && event.fixed !== true;

  #onClick(event: MouseEvent): void {
    const target = event.target as HTMLElement;
    const more = target.closest<HTMLElement>('[data-more]')?.dataset['more'];
    const day = target.closest<HTMLElement>('[data-open-day]')?.dataset['openDay'];
    const chosen = target.closest<HTMLElement>('.event');

    if (this.#dragged) {
      this.#dragged = false;
    } else if (chosen !== null) {
      const id = chosen.dataset['id']!;

      this.#current = chosen.dataset['place']!;

      if (this.#pressed === id) {
        this.#setSelected('');
      } else {
        this.#select(id, chosen.dataset['place']!);
      }
    } else if (more !== undefined) {
      this.#more = more;
      this.#host.requestUpdate();
    } else if (day !== undefined) {
      this.#go(Temporal.PlainDate.from(day), 'day');
    }
  }

  // The context menu around the calendar gets the entries of the event below, right before it opens; without any it
  // stays closed (the browser's own menu shows).
  #prepareMenu(event: Event): void {
    if (event.defaultPrevented) {
      return;
    }

    // A press that opens a menu (Ctrl and a click on a Mac) is no drag.
    this.#drag.cancel();

    const chosen = (event.target as HTMLElement).closest<HTMLElement>('.event');
    const placed = chosen === null ? undefined : this.#find(chosen.dataset['id']!);
    const menu = (event.currentTarget as HTMLElement).parentElement as ContextMenuElement;

    menu.items = placed === undefined ? [] : this.eventMenu?.(placed.event) ?? [];
  }

  #detailsEntries(placed: PlacedEvent | undefined): readonly MenuEntry[] {
    const source = this.eventMenu;

    if (placed === undefined || source === null) {
      this.#detailsMenu = undefined;
    } else if (this.#detailsMenu?.event !== placed.event || this.#detailsMenu.source !== source) {
      this.#detailsMenu = { event: placed.event, source, entries: source(placed.event) };
    }

    return this.#detailsMenu?.entries ?? [];
  }

  // --- The pointer ---

  #onPointerDown(event: PointerEvent): void {
    const target = event.target as HTMLElement;
    const hadPopup = this.selected !== '' || this.#more !== '';

    this.#pressed = this.selected;
    this.#dragged = false;

    if (event.button !== 0 || this.view === 'list' || target.closest('.popup') !== null) {
      return;
    }

    const grabbed = this.#targetAt(event.clientX, event.clientY);
    const chosen = target.closest<HTMLElement>('.event');

    if (grabbed === undefined) {
      return;
    }

    if (chosen !== null) {
      const placed = this.#find(chosen.dataset['id']!);

      if (placed !== undefined && this.#isEditable(placed)) {
        this.#startDrag(event, placed, (to) =>
          target.closest('[data-resize]') === null
            ? this.#movedTo(placed, grabbed, to)
            : this.#resizedTo(placed, to));
      }
    } else if (this.creatable && !hadPopup && target.closest('[data-drop]') !== null) {
      // A press that closes a popover does only that. One on a day's number that is no drag opens the day.
      this.#startCreating(event, grabbed, target.closest('[data-open-day]') !== null);
    }
  }

  #startDrag(event: PointerEvent, original: PlacedEvent, changed: (to: Target) => CalendarEvent): void {
    this.#track(event, (to) => ({ placed: placedEvent(changed(to), this.#zone)!, original }), (draft) => {
      this.#dragged = draft !== undefined;

      if (draft !== undefined) {
        this.#change(original, draft.placed.event);
      }
    });
  }

  #startCreating(event: PointerEvent, from: Target, opensDay: boolean): void {
    const step = this.minuteStep;
    const text = createLocalizer(this.#host.i18n);
    const allDay = from.minutes === null;

    // Whole steps from the first place to the other, whichever is earlier; in the hours always of the first day.
    const stretch = (to: Target): [Temporal.PlainDateTime, Temporal.PlainDateTime] => {
      if (from.minutes === null) {
        const [first, last] = isBefore(to.day, from.day) ? [to.day, from.day] : [from.day, to.day];

        return [startOf(first), startOf(last.add({ days: 1 }))];
      }

      const other = to.minutes ?? 0;
      const start = Math.floor(Math.min(from.minutes, other) / step) * step;

      return [
        startOf(from.day, Math.min(start, MINUTES_PER_DAY - step)),
        startOf(from.day, Math.max(Math.ceil(Math.max(from.minutes, other) / step) * step, start + step)),
      ];
    };

    const draftOf = (to: Target): Draft => ({
      placed: placedEvent(
        { id: NEW_ID, title: text('calendarNewEvent', null), ...createDetailOf(...stretch(to), allDay) },
        this.#zone,
      )!,
      original: undefined,
    });

    // After the press is over: the browser closes at its end what the app opens for the new event (its details).
    const create = (start: Temporal.PlainDateTime, end: Temporal.PlainDateTime) =>
      setTimeout(() => this.#create(start, end, allDay));

    this.#track(event, draftOf, (draft) => {
      this.#dragged = draft !== undefined;

      if (draft !== undefined) {
        create(draft.placed.start, draft.placed.end);
      } else if (!opensDay) {
        // A press alone: the day, or an hour from there.
        const [start, end] = stretch(from);

        this.#cursor = allDay ? startOf(from.day, CURSOR_HOUR * MINUTES_PER_HOUR) : start;
        create(start, allDay ? end : start.add({ hours: 1 }));
      }

      this.#host.requestUpdate();
    });
  }

  // Follows the pointer: the draft of each place it is at, and the last one at its end; none: it was no drag.
  #track(event: PointerEvent, draftOf: (to: Target) => Draft, end: (draft: Draft | undefined) => void): void {
    const clear = () => {
      this.#draft = undefined;
      this.#host.requestUpdate();
    };

    this.#drag.start(event, {
      move: (x, y) => {
        const target = this.#targetAt(x, y);

        if (target !== undefined) {
          this.#draft = draftOf(target);
          this.#host.requestUpdate();
        }
      },
      end: (dragged) => {
        const draft = dragged ? this.#draft : undefined;

        clear();
        end(draft);
      },
      cancel: clear,
      scroller: () => this.shadowRoot!.querySelector<HTMLElement>('.scroller, .weeks'),
    });
  }

  // The day (and the time) at a point; outside of all of them the nearest one.
  #targetAt(x: number, y: number): Target | undefined {
    const root = this.shadowRoot!;
    const hours = root.querySelector<HTMLElement>('.hours');
    const top = root.querySelector('.top')?.getBoundingClientRect();
    // The row of whole days lies over the scrolled hours.
    const kind = hours !== null && top !== undefined && y >= top.bottom ? 'time' : 'day';
    let nearest: { element: HTMLElement; rect: DOMRect; distance: number } | undefined;

    for (const element of root.querySelectorAll<HTMLElement>(`[data-drop="${kind}"]`)) {
      const rect = element.getBoundingClientRect();
      const distance = Math.hypot(
        Math.max(rect.left - x, 0, x - rect.right),
        Math.max(rect.top - y, 0, y - rect.bottom),
      );

      if (nearest === undefined || distance < nearest.distance) {
        nearest = { element, rect, distance };
      }
    }

    if (nearest === undefined) {
      return undefined;
    }

    const day = Temporal.PlainDate.from(nearest.element.dataset['cell']!);

    if (kind === 'day' || hours === null) {
      return { day, minutes: null };
    }

    const from = Number(hours.dataset['from']) * MINUTES_PER_HOUR;
    const to = Number(hours.dataset['to']) * MINUTES_PER_HOUR;
    const share = nearest.rect.height === 0 ? 0 : (y - nearest.rect.top) / nearest.rect.height;

    return { day, minutes: from + Math.min(Math.max(share, 0), 1) * (to - from) };
  }

  // An event moved by the pointer from one place to another.
  #movedTo(placed: PlacedEvent, from: Target, to: Target): CalendarEvent {
    const step = this.minuteStep;

    if (to.minutes !== null) {
      // Held where it was grabbed; one from the row of whole days by its start.
      const offset = from.minutes === null ? 0 : minutesBetween(placed.start, startOf(from.day)) + from.minutes;
      const start = Math.round((to.minutes - offset) / step) * step;

      return movedEvent(
        placed,
        startOf(to.day, Math.min(Math.max(start, 0), MINUTES_PER_DAY - step)),
        false,
        this.#zone,
      );
    }

    // From the hours to the row of whole days: an event of that day.
    if (from.minutes !== null) {
      return movedEvent(placed, startOf(to.day), true, this.#zone);
    }

    const days = from.day.until(to.day).days;

    return movedEvent(placed, placed.start.add({ days }), placed.allDay, this.#zone);
  }

  // An event whose end the pointer has.
  #resizedTo(placed: PlacedEvent, to: Target): CalendarEvent {
    const step = this.minuteStep;

    const end = placed.long
      ? placed.end.add({ days: placed.lastDay.until(to.day).days })
      : startOf(to.day, Math.round((to.minutes ?? 0) / step) * step);

    return this.#endingAt(placed, end);
  }

  // An event with another end, at least a step (or a day) long.
  #endingAt(placed: PlacedEvent, end: Temporal.PlainDateTime): CalendarEvent {
    const least = placed.start.add(placed.long ? { days: 1 } : { minutes: this.minuteStep });

    return resizedEvent(placed, Temporal.PlainDateTime.compare(end, least) < 0 ? least : end, this.#zone);
  }

  // --- The keyboard ---

  #onKeyDown(event: KeyboardEvent): void {
    const target = event.target as HTMLElement;

    if (event.key === 'F10' && event.shiftKey) {
      this.#prepareMenu(event);
    }

    if (event.ctrlKey || event.metaKey || target.closest('.popup') !== null) {
      return;
    }

    const chosen = target.closest<HTMLElement>('.event');

    const isHandled = chosen !== null
      ? event.altKey ? this.#onEditKey(event, chosen) : this.#onEventKey(event, chosen)
      : target.matches('.cursor, .cell') && !event.altKey && this.#onCursorKey(event);

    if (isHandled) {
      event.preventDefault();
    }
  }

  // An arrow key as steps to the side and down; the sides swapped right-to-left.
  #arrowOf(key: string): [x: number, y: number] | undefined {
    const forward = this.matches(':dir(rtl)') ? -1 : 1;

    switch (key) {
      case 'ArrowRight':
        return [forward, 0];
      case 'ArrowLeft':
        return [-forward, 0];
      case 'ArrowDown':
        return [0, 1];
      case 'ArrowUp':
        return [0, -1];
      default:
        return undefined;
    }
  }

  // Moves through the events, in their order.
  #onEventKey({ key }: KeyboardEvent, chosen: HTMLElement): boolean {
    // Enter and Space are the button's click; no pointer was pressed before it.
    if (key === 'Enter' || key === ' ') {
      this.#pressed = '';
      this.#dragged = false;

      return false;
    }

    const events = this.#eventElements();
    const arrow = this.#arrowOf(key);

    const next = key === 'Home'
      ? events[0]
      : key === 'End'
      ? events.at(-1)
      : arrow === undefined
      ? undefined
      : events[events.indexOf(chosen) + arrow[0] + arrow[1]];

    if (next !== undefined) {
      this.#current = next.dataset['place']!;
      this.#syncTabStops(this.shadowRoot!);
      next.focus();
    }

    return next !== undefined || arrow !== undefined;
  }

  // Alt with an arrow moves the event, with Shift too its end.
  #onEditKey(event: KeyboardEvent, chosen: HTMLElement): boolean {
    const placed = this.#find(chosen.dataset['id']!);
    const arrow = this.#arrowOf(event.key);

    if (placed === undefined || arrow === undefined || this.view === 'list' || !this.#isEditable(placed)) {
      return false;
    }

    const [x, y] = arrow;
    const isMonth = this.view === 'month';
    const inHours = !isMonth && !placed.long;

    const step = isMonth ? { days: x + y * 7 } : inHours ? { days: x, minutes: y * this.minuteStep } : { days: x };

    if (event.shiftKey) {
      // A time in the month has no end to be seen there.
      if (inHours ? y !== 0 : x !== 0 && placed.long) {
        this.#change(placed, this.#endingAt(placed, placed.end.add(step)));
      }
    } else if (x !== 0 || isMonth || inHours) {
      this.#change(placed, movedEvent(placed, placed.start.add(step), placed.allDay, this.#zone));
    }

    // Where it went, also out of what is shown.
    const moved = this.#find(placed.event.id);

    if (moved !== undefined && !this.#shown().weeks.flat().some((day) => isOnDay(moved, day))) {
      this.#go(moved.firstDay);
    }

    this.#current = '';
    this.#focusNext = { id: placed.event.id };
    this.#host.requestUpdate();

    return true;
  }

  // Moves the keyboard's place; Enter creates an event there, else opens the day.
  #onCursorKey({ key, shiftKey }: KeyboardEvent): boolean {
    const shown = this.#shown();
    const isMonth = this.view === 'month';
    const cursor = this.#cursorIn(shown);
    const week = weekInfoOf(this.#locale);

    if (key === 'Enter' || key === ' ') {
      if (this.creatable) {
        const start = isMonth ? startOf(cursor.toPlainDate()) : cursor;

        this.#create(start, start.add(isMonth ? { days: 1 } : { hours: 1 }), isMonth);
      } else if (this.views.includes('day')) {
        this.#go(cursor.toPlainDate(), 'day');
      }

      return true;
    }

    const arrow = this.#arrowOf(key);
    let next: Temporal.PlainDateTime;

    if (key === 'PageDown' || key === 'PageUp') {
      const step = key === 'PageDown' ? 1 : -1;

      next = cursor.add(isMonth ? (shiftKey ? { years: step } : { months: step }) : { weeks: step });
    } else if (arrow === undefined) {
      return false;
    } else {
      const [x, y] = arrow;

      next = cursor.add(isMonth ? { days: x + y * 7 } : { days: x });

      if (!isMonth && y !== 0) {
        const minutes = dayMinutesOf(cursor) + y * this.minuteStep;

        // The day's hours end at its ends.
        next = minutes < 0 || minutes >= MINUTES_PER_DAY ? cursor : startOf(cursor.toPlainDate(), minutes);
      }
    }

    // Over a weekend that is left out.
    while (this.hideWeekends && this.view !== 'day' && week.weekend.includes(next.dayOfWeek)) {
      next = next.add({ days: Temporal.PlainDateTime.compare(next, cursor) < 0 ? -1 : 1 });
    }

    const day = next.toPlainDate();

    this.#cursor = next;
    this.#focusNext = 'cursor';
    this.#host.requestUpdate();

    if (isMonth ? day.month !== shown.first.month : !shown.weeks.flat().some((each) => each.equals(day))) {
      this.#go(day);
    }

    return true;
  }

  // --- The render ---

  #render(): VElement {
    const text = createLocalizer(this.#host.i18n);
    const formats = formatsOf(this.#locale);
    const shown = this.#shown();
    const days = shown.weeks.flat();
    const draft = this.#draft;

    this.#loads.sync(this.load, { start: String(days[0]), end: String(days.at(-1)) });

    const placed = this.#placed();
    const events = placed.filter(({ event }) => event.background !== true);
    const grounds = placed.filter(({ event }) => event.background === true);
    const isTime = this.view === 'week' || this.view === 'day';

    const context: ViewContext = {
      text,
      formats,
      now: this.#now(),
      weekend: weekInfoOf(this.#locale).weekend,
      selected: this.selected,
      creatable: this.creatable,
      opensDays: this.view !== 'day' && this.views.includes('day'),
      isEditable: this.#isEditable,
      isDragged: (each) => each === draft?.placed,
    };

    const hours = this.#hours(shown, events);
    const name = this.label === '' ? text('calendarLabel', null) : this.label;
    const selected = this.selected === '' ? undefined : events.find(({ event }) => event.id === this.selected);

    return h(
      contextMenuTag(),
      null,
      <div
        class="calendar"
        role="group"
        aria-label={name}
        data-dragging={draft === undefined ? undefined : ''}
        onpointerdown={(event: PointerEvent) => this.#onPointerDown(event)}
        onclick={(event: MouseEvent) => this.#onClick(event)}
        onkeydown={(event: KeyboardEvent) => this.#onKeyDown(event)}
        oncontextmenu={(event: MouseEvent) => this.#prepareMenu(event)}
      >
        {this.#toolbar(context, shown)}
        <span class="status" role="status">{this.#announcement}</span>
        {this.#loads.failed
          ? (
            <div class="failure" role="alert" key="failure">
              {text('calendarLoadError', null)}
              {h(
                buttonTag(),
                { type: 'button', size: 'small', onclick: () => this.reload() },
                text('calendarRetry', null),
              )}
            </div>
          )
          : null}
        <div class="body" key="body" aria-busy={this.#loads.loading ? 'true' : undefined}>
          {this.#loads.loading
            ? <div class="loading" key="loading" role="progressbar" aria-label={text('calendarLoading', null)} />
            : null}
          {this.view === 'month'
            ? (
              <MonthView
                shown={shown}
                events={events}
                grounds={grounds}
                maxLanes={this.#maxLanes}
                showWeekNumbers={this.showWeekNumbers}
                context={context}
              />
            )
            : isTime
            ? (
              <TimeView
                shown={shown}
                events={events}
                grounds={grounds}
                hours={hours}
                cursor={this.creatable ? this.#cursorIn(shown, hours) : undefined}
                minuteStep={this.minuteStep}
                showWeekNumbers={this.showWeekNumbers && this.view === 'week'}
                context={context}
              />
            )
            : <ListView shown={shown} events={events} grounds={grounds} context={context} />}
        </div>
        {this.#dayPopup(events, grounds, context)}
        {this.#details(selected, context)}
      </div>,
    );
  }

  #toolbar({ text, formats, now }: ViewContext, shown: ShownDays): VElement {
    const date = this.#date();
    const stepButton = (step: 1 | -1, label: string) =>
      h(
        buttonTag(),
        { type: 'button', variant: 'subtle', 'aria-label': label, onclick: () => this.#step(step) },
        <span class="step-icon" data-step={step < 0 ? 'previous' : 'next'} />,
      );

    const chooseView = (view: string) => {
      if (isView(view) && view !== this.view) {
        this.#go(date, view);
      }
    };

    // Its controls fire events of their own, some of the calendar's names: they stay inside.
    const keep = (event: Event) => event.stopPropagation();

    return (
      <div class="toolbar" part="toolbar" key="toolbar" onchange={keep} oninput={keep}>
        {h(
          buttonTag(),
          { type: 'button', onclick: () => this.#go(now.toPlainDate()) },
          text('calendarToday', null),
        )}
        <div class="steps">
          {stepButton(-1, text('calendarPrevious', null))}
          {stepButton(1, text('calendarNext', null))}
        </div>
        {h(
          popoverTag(),
          {
            label: text('calendarChooseDate', null),
            open: this.#pickerOpen,
            ontoggle: (event: Event) => {
              this.#pickerOpen = (event.currentTarget as PopoverElement).open;
              this.#host.requestUpdate();
            },
          },
          h(
            buttonTag(),
            { type: 'button', variant: 'subtle', 'aria-description': text('calendarChooseDate', null) },
            <span class="title" part="title">
              {formats.title(this.view, date, shown)}
              <span class="title-icon" />
            </span>,
          ),
          <div slot="content" class="picker">
            {this.#pickerOpen
              ? h(datePickerTag(), {
                value: date.toString(),
                highlightCurrent: true,
                onchange: (event: Event) => {
                  const { value } = event.currentTarget as DatePickerElement;

                  if (value !== '') {
                    this.#pickerOpen = false;
                    this.#go(Temporal.PlainDate.from(value));
                  }
                },
              })
              : null}
          </div>,
        )}
        <div class="end">
          {this.views.length < 2 ? null : (
            <>
              {h(radioGroupTag(), {
                class: 'views',
                label: text('calendarView', null),
                appearance: 'segmented',
                options: this.views.map((view) => ({ value: view, label: text(viewTexts[view], null) })),
                value: this.view,
                onchange: (event: Event) => chooseView((event.currentTarget as RadioGroupElement).value),
              })}
              {h(
                menuButtonTag(),
                {
                  class: 'views-menu',
                  placement: 'bottom-end',
                  items: this.views.map((view): MenuEntry => ({
                    kind: 'radio',
                    label: text(viewTexts[view], null),
                    checked: view === this.view,
                    onSelect: () => chooseView(view),
                  })),
                },
                text(viewTexts[this.view], null),
              )}
            </>
          )}
          <slot name="actions" />
        </div>
      </div>
    );
  }

  // A day's events that do not fit into its place.
  #dayPopup(events: readonly PlacedEvent[], grounds: readonly PlacedEvent[], context: ViewContext): VElement {
    return (
      <div
        class="popup day-popup"
        key="day-popup"
        popover="auto"
        role="dialog"
        aria-label={this.#more === '' ? undefined : context.formats.fullDay(Temporal.PlainDate.from(this.#more))}
        {...this.#closingProps(() => {
          this.#more = '';
          this.#host.requestUpdate();
        })}
      >
        {this.#more === ''
          ? null
          : (
            <DayEntries
              day={Temporal.PlainDate.from(this.#more)}
              events={events}
              grounds={grounds}
              context={context}
            />
          )}
      </div>
    );
  }

  #details(placed: PlacedEvent | undefined, { formats, text }: ViewContext): VElement {
    const entries = this.#detailsEntries(placed);

    return (
      <div
        class="popup details"
        part="details"
        key="details"
        popover="auto"
        role="dialog"
        aria-label={placed?.event.title}
        data-menu={entries.length > 0 ? '' : undefined}
        {...this.#closingProps(() => this.#setSelected(''))}
      >
        <slot name="details">
          {placed === undefined ? null : (
            <>
              <div class="details-title">
                <span class="details-dot" style={colorStyle(placed.event.color)}>
                  <span class="event-dot" />
                </span>
                <span>{placed.event.title}</span>
              </div>
              <div class="details-when">{formats.when(placed)}</div>
              {placed.event.description === undefined
                ? null
                : <div class="details-description">{placed.event.description}</div>}
            </>
          )}
        </slot>
        <slot
          name="details-actions"
          class="details-actions"
          onslotchange={({ currentTarget }: Event) => {
            const slot = currentTarget as HTMLSlotElement;

            slot.toggleAttribute('data-filled', isFilled(slot));
          }}
        />
        {placed === undefined || entries.length === 0 ? null : h(
          menuButtonTag(),
          {
            key: 'menu',
            class: 'details-menu',
            variant: 'subtle',
            placement: 'bottom-end',
            chevronless: true,
            'aria-label': text('calendarActionsFor', { title: placed.event.title }),
            items: entries,
          },
          <span class="dots" aria-hidden="true" />,
        )}
      </div>
    );
  }
}

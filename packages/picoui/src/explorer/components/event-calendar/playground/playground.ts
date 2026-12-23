import type { CalendarEvent, CalendarEventMenu, EventCalendarElement } from '../../../../main/index.js';
import '../../../../main/ui/index.js';

import type { PlaygroundFlag, PlaygroundSetting, PlaygroundState } from '../../../playground/controls.js';
import { createControls, partOf } from '../../../playground/controls.js';
import { colors, dayFrom, teamEvents } from '../data.js';
import { loadEvents } from '../server.js';
import { openEditDialog } from './edit-dialog.js';
import './playground.css';

export { EventCalendarPlayground as PagePlayground };

const BROWSER_ZONE = 'browser';

// The element's settings with a set of values: the attribute, its values and the one the playground starts with.
const settings: readonly PlaygroundSetting[] = [
  { name: 'day-start', values: ['0', '6', '7', '8', '9'], start: '7' },
  { name: 'day-end', values: ['17', '18', '20', '22', '24'], start: '20' },
  { name: 'minute-step', values: ['5', '10', '15', '30', '60'], start: '15' },
  { name: 'time-zone', values: [BROWSER_ZONE, 'Europe/Berlin', 'America/New_York', 'Asia/Tokyo'], start: BROWSER_ZONE },
];

// Its boolean attributes, and what it shows.
const flags: readonly PlaygroundFlag[] = [
  { name: 'editable', on: true },
  { name: 'creatable', on: true },
  { name: 'hide-weekends' },
  { name: 'show-week-numbers', on: true },
  { name: 'menu', label: 'Event menu', on: true },
  { name: 'loaded', label: 'Events of a server' },
  { name: 'grounds', label: 'Background events', on: true },
];

const grounds: readonly CalendarEvent[] = [
  {
    id: 'holiday',
    title: 'Holiday',
    start: dayFrom(4),
    color: colors.red,
    background: true,
  },
  {
    id: 'focus',
    title: 'Focus time',
    start: `${dayFrom(1)}T13:00`,
    end: `${dayFrom(1)}T17:00`,
    color: colors.green,
    background: true,
  },
];

// A moment, which the time zone moves.
const call: CalendarEvent = {
  id: 'call',
  title: 'Call at 10:00 UTC',
  start: `${dayFrom(2)}T10:00:00Z`,
  end: `${dayFrom(2)}T10:45:00Z`,
  color: colors.green,
};

const markup = /* html */ `
  <ui-event-calendar view="week" data-part="calendar">
    <ui-button type="button" size="small" variant="danger" slot="details-actions" data-part="delete">Delete</ui-button>
  </ui-event-calendar>
  <p class="event-calendar-playground__last">Double-click an event to edit it.</p>
  <p class="event-calendar-playground__last" role="status">Last event: <output data-part="last">none yet</output></p>
`;

// The playground of the page "Event calendar": the calendar of a made-up team, and above it a control per attribute. What
// the user moves, creates and deletes stays; below it what the element told last. A double click on an
// event opens a dialog of the playground's to edit it.
// A light DOM element, exported and not registered: the explorer registers it.
class EventCalendarPlayground extends HTMLElement {
  #rendered = false;

  connectedCallback(): void {
    if (!this.#rendered) {
      this.#rendered = true;
      this.#render();
    }
  }

  #render(): void {
    this.innerHTML = markup;

    const calendar = partOf<EventCalendarElement>(this, 'calendar');
    const last = partOf<HTMLOutputElement>(this, 'last');
    const remove = partOf<HTMLElement>(this, 'delete');
    let count = 0;

    // The event of the last click, `''` for a click beside the events.
    let clicked = '';
    let selecting = false;

    const edit = async (event: CalendarEvent) => {
      calendar.selected = '';

      const edited = await openEditDialog(this, event, calendar.timeZone);

      if (edited !== undefined) {
        calendar.events = calendar.events.flatMap((each) => each.id !== event.id ? [each] : edited ?? []);
        last.value = edited === null ? `delete (${event.title})` : `edit (${edited.title})`;
      }
    };

    // The server's events are not the playground's to edit or delete.
    const isOwn = (event: CalendarEvent) => calendar.events.includes(event);

    const menuOf: CalendarEventMenu = (event) => [
      { label: 'Edit…', disabled: !isOwn(event), onSelect: () => void edit(event) },
      {
        label: 'Show day',
        onSelect: () => {
          calendar.date = event.start.slice(0, 10);
          calendar.view = 'day';
        },
      },
      {
        label: 'Delete',
        danger: true,
        disabled: !isOwn(event),
        onSelect: () => {
          calendar.events = calendar.events.filter((each) => each !== event);
        },
      },
    ];

    calendar.events = [...teamEvents, call];
    calendar.before(createControls({ settings, flags, onChange: (state) => apply(calendar, state, menuOf) }));

    calendar.addEventListener('create', ({ detail }) => {
      const event: CalendarEvent = { id: `new-${++count}`, title: `New event ${count}`, ...detail };

      calendar.events = [...calendar.events, event];
      // Its details show at once.
      calendar.selected = event.id;
      remove.hidden = false;
      last.value = `create (${detail.start} – ${detail.end})`;
    });

    calendar.addEventListener('change', ({ detail: { event } }) => {
      last.value = `change (${event.title}: ${event.start} – ${event.end ?? 'no end'})`;
    });

    calendar.addEventListener('select', ({ detail }) => {
      // The server's events are not the playground's to delete.
      remove.hidden = !calendar.events.some((event) => event.id === detail.id);
      last.value = `select (${detail.id})`;
      clicked = detail.id;
      selecting = true;
    });

    // A click on an event selects it, the second one closes its details again; one of the two fires `select`, which
    // comes before the click arrives here.
    calendar.addEventListener('click', ({ detail }) => {
      if (!selecting && detail === 1) {
        clicked = '';
      }

      selecting = false;
    });

    calendar.addEventListener('dblclick', () => {
      const event = calendar.events.find(({ id }) => id === clicked);

      if (event !== undefined) {
        void edit(event);
      }
    });

    calendar.addEventListener('viewchange', () => {
      last.value = `viewchange (${calendar.view}, ${calendar.date})`;
    });

    remove.addEventListener('click', () => {
      calendar.events = calendar.events.filter((event) => event.id !== calendar.selected);
      calendar.selected = '';
    });
  }
}

function apply(calendar: EventCalendarElement, state: PlaygroundState, menuOf: CalendarEventMenu): void {
  const zone = state.setting('time-zone');
  const others = calendar.events.filter((event) => event.background !== true);

  calendar.dayStart = Number(state.setting('day-start'));
  calendar.dayEnd = Number(state.setting('day-end'));
  calendar.minuteStep = Number(state.setting('minute-step'));
  calendar.timeZone = zone === BROWSER_ZONE ? '' : zone;
  calendar.editable = state.flag('editable');
  calendar.creatable = state.flag('creatable');
  calendar.hideWeekends = state.flag('hide-weekends');
  calendar.showWeekNumbers = state.flag('show-week-numbers');
  calendar.eventMenu = state.flag('menu') ? menuOf : null;
  calendar.load = state.flag('loaded') ? loadEvents : null;
  calendar.events = state.flag('grounds') ? [...others, ...grounds] : others;
}

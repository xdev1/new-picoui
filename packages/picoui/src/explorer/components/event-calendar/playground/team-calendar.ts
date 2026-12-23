import type {
  BadgeElement,
  ButtonElement,
  CalendarEvent,
  CalendarEventLoader,
  CalendarEventMenu,
  EventCalendarElement,
} from '../../../../main/index.js';
import '../../../../main/ui/index.js';

import { icons } from '../../../icons.js';
import { partOf } from '../../../playground/controls.js';
import { colors, dayFrom, teamEvents } from '../data.js';
import { loadEvents } from '../server.js';
import { openEditDialog } from './edit-dialog.js';
import { whenOf, zoneOf } from './event-times.js';
import './playground.css';

export type { TeamCalendarOptions };
export { setUpTeamCalendar };

/** What of the calendar's features the app around it uses. */
type TeamCalendarOptions = {
  /** An event's menu (`eventMenu`). */
  menu: boolean;
  /** The stand-ups and reviews of a made-up server (`load`). */
  loaded: boolean;
  /** A holiday and a closed time behind the events (`background`). */
  backgrounds: boolean;
  /** The app's own details of an event (the slot `details`), else the built-in ones. */
  ownDetails: boolean;
  /** The app's buttons in the toolbar (the slot `actions`). */
  toolbarButtons: boolean;
  /** A click opens the app's dialog in place of the details (a canceled `select`). */
  clickEdits: boolean;
  /** An event cannot be moved to a Saturday or Sunday (a canceled `change`). */
  weekendFree: boolean;
};

const defaultOptions = {
  menu: true,
  loaded: true,
  backgrounds: true,
  ownDetails: true,
  toolbarButtons: true,
  clickEdits: false,
  weekendFree: true,
} as const satisfies TeamCalendarOptions;

const backgrounds: readonly CalendarEvent[] = [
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

const slotted = /* html */ `
  <ui-button type="button" slot="actions" data-part="reload">Reload</ui-button>
  <ui-button type="button" variant="primary" slot="actions" data-part="new">New event</ui-button>
  <div class="team-calendar__details" slot="details" data-part="details">
    <div class="team-calendar__title">
      <ui-heading level="4" data-part="title"></ui-heading>
      <ui-badge data-part="badge"></ui-badge>
    </div>
    <ui-description-list>
      <ui-description-list-item label="When" data-part="when"></ui-description-list-item>
      <ui-description-list-item label="Info" data-part="info"></ui-description-list-item>
    </ui-description-list>
  </div>
  <ui-button type="button" size="small" slot="details-actions" data-part="edit">Edit…</ui-button>
  <ui-button type="button" size="small" danger slot="details-actions" data-part="delete">Delete</ui-button>
`;

const isWeekend = (text: string) => Temporal.PlainDate.from(text.slice(0, 10)).dayOfWeek > 5;

/**
 * Makes an event calendar that of a made-up team, with every feature an app around it can use: the page's live demo
 * and its playground. What the user moves, creates, edits and deletes stays. `tell` gets each event of the element as
 * a text. Gives a function that changes the options; all are on at first but the click that edits.
 */
function setUpTeamCalendar(
  calendar: EventCalendarElement,
  tell: (text: string) => void,
): (options: TeamCalendarOptions) => void {
  const content = document.createElement('div');

  content.innerHTML = slotted;

  const reload = partOf<ButtonElement>(content, 'reload');
  const add = partOf<ButtonElement>(content, 'new');
  const details = partOf<HTMLElement>(content, 'details');
  const info = partOf<HTMLElement>(content, 'info');
  const badge = partOf<BadgeElement>(content, 'badge');
  const editButton = partOf<ButtonElement>(content, 'edit');
  const deleteButton = partOf<ButtonElement>(content, 'delete');
  let options: TeamCalendarOptions = defaultOptions;
  let loaded: readonly CalendarEvent[] = [];
  let count = 0;

  // The event of the last click, `''` for a click beside the events.
  let clicked = '';
  let selecting = false;

  // The server's events are not the app's to edit or delete.
  const ownEvent = (id: string) => calendar.events.find((event) => event.id === id);

  const load: CalendarEventLoader = async (range, signal) => {
    loaded = await loadEvents(range, signal);

    return loaded;
  };

  const edit = async (event: CalendarEvent) => {
    calendar.selected = '';

    const edited = await openEditDialog(calendar, event, calendar.timeZone);

    if (edited !== undefined) {
      calendar.events = calendar.events.flatMap((each) => each.id !== event.id ? [each] : edited ?? []);
      tell(edited === null ? `delete (${event.title})` : `edit (${edited.title})`);
    }
  };

  const remove = (event: CalendarEvent) => {
    calendar.selected = '';
    calendar.events = calendar.events.filter((each) => each.id !== event.id);
    tell(`delete (${event.title})`);
  };

  // Fills the details before they show.
  const describe = (id: string) => {
    const own = ownEvent(id);
    const event = own ?? loaded.find((each) => each.id === id);

    if (event === undefined) {
      return;
    }

    partOf(details, 'title').textContent = event.title;
    partOf(details, 'when').textContent = whenOf(event, zoneOf(calendar.timeZone));
    info.textContent = event.description ?? '';
    info.hidden = event.description === undefined;
    badge.hidden = own !== undefined && event.fixed !== true;
    badge.textContent = own === undefined ? 'Server' : 'Fixed';
    badge.tone = own === undefined ? 'info' : 'warning';
    editButton.disabled = own === undefined;
    deleteButton.disabled = own === undefined;
  };

  const menuOf: CalendarEventMenu = (event) => {
    const isOwn = ownEvent(event.id) !== undefined;

    return [
      {
        label: 'Edit…',
        icon: icons.edit,
        disabled: !isOwn,
        onSelect: () => void edit(event),
      },
      {
        label: 'Show day',
        icon: icons.calendar,
        onSelect: () => {
          calendar.date = event.start.slice(0, 10);
          calendar.view = 'day';
        },
      },
      {
        label: 'Delete',
        icon: icons.trash,
        danger: true,
        disabled: !isOwn,
        onSelect: () => remove(event),
      },
    ];
  };

  const apply = (next: TeamCalendarOptions) => {
    options = next;

    const others = calendar.events.filter((event) => event.background !== true);

    calendar.eventMenu = options.menu ? menuOf : null;
    calendar.load = options.loaded ? load : null;
    calendar.events = options.backgrounds ? [...others, ...backgrounds] : others;
    calendar.replaceChildren(
      ...(options.toolbarButtons ? [...(options.loaded ? [reload] : []), add] : []),
      ...(options.ownDetails ? [details] : []),
      editButton,
      deleteButton,
    );
  };

  calendar.events = [...teamEvents, call];
  apply(options);

  calendar.addEventListener('select', (event) => {
    const { id } = event.detail;
    const own = ownEvent(id);

    clicked = id;
    selecting = true;
    describe(id);
    tell(`select (${id})`);

    if (options.clickEdits && own !== undefined) {
      event.preventDefault();
      void edit(own);
    }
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
    const event = ownEvent(clicked);

    if (event !== undefined && !options.clickEdits) {
      void edit(event);
    }
  });

  calendar.addEventListener('create', ({ detail }) => {
    const event: CalendarEvent = { id: `new-${++count}`, title: `New event ${count}`, ...detail };

    calendar.events = [...calendar.events, event];
    // Its details show at once.
    describe(event.id);
    calendar.selected = event.id;
    tell(`create (${detail.start} – ${detail.end})`);
  });

  calendar.addEventListener('change', (change) => {
    const { event, previous } = change.detail;

    if (options.weekendFree && event.start !== previous.start && isWeekend(event.start)) {
      change.preventDefault();
      tell('change, canceled: the weekend stays free');
    } else {
      tell(`change (${event.title}: ${event.start} – ${event.end ?? 'no end'})`);
    }
  });

  calendar.addEventListener('viewchange', () => tell(`viewchange (${calendar.view}, ${calendar.date})`));
  reload.addEventListener('click', () => calendar.reload());

  add.addEventListener('click', async () => {
    const day = calendar.date === '' ? Temporal.Now.plainDateISO().toString() : calendar.date;

    const event = await openEditDialog(
      calendar,
      {
        id: `new-${++count}`,
        title: `New event ${count}`,
        start: `${day}T09:00`,
        end: `${day}T10:00`,
      },
      calendar.timeZone,
      true,
    );

    if (event) {
      calendar.events = [...calendar.events, event];
      tell(`new (${event.title})`);
    }
  });

  editButton.addEventListener('click', () => {
    const event = ownEvent(calendar.selected);

    if (event !== undefined) {
      void edit(event);
    }
  });

  deleteButton.addEventListener('click', () => {
    const event = ownEvent(calendar.selected);

    if (event !== undefined) {
      remove(event);
    }
  });

  return apply;
}

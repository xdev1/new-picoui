import type { EventCalendarElement, EventCalendarView } from '../../../../main/index.js';
import '../../../../main/ui/index.js';

import type { PlaygroundFlag, PlaygroundSetting, PlaygroundState } from '../../../playground/controls.js';
import { createControls, partOf } from '../../../playground/controls.js';
import type { TeamCalendarOptions } from './team-calendar.js';
import { setUpTeamCalendar } from './team-calendar.js';
import './playground.css';

export { EventCalendarPlayground as PagePlayground };

const BROWSER_ZONE = 'browser';

// The element's settings with a set of values: the attribute, its values and the one the playground starts with.
const settings: readonly PlaygroundSetting[] = [
  {
    name: 'views',
    values: ['month week day list', 'week day', 'month list', 'week'],
    start: 'month week day list',
  },
  {
    name: 'day-start',
    values: ['0', '6', '7', '8', '9'],
    start: '7',
  },
  {
    name: 'day-end',
    values: ['17', '18', '20', '22', '24'],
    start: '20',
  },
  {
    name: 'minute-step',
    values: ['5', '10', '15', '30', '60'],
    start: '15',
  },
  {
    name: 'time-zone',
    values: [BROWSER_ZONE, 'Europe/Berlin', 'America/New_York', 'Asia/Tokyo'],
    start: BROWSER_ZONE,
  },
];

// Its boolean attributes, and what the app around it does.
const flags: readonly PlaygroundFlag[] = [
  { name: 'editable', on: true },
  { name: 'creatable', on: true },
  { name: 'hide-weekends' },
  { name: 'show-week-numbers', on: true },
  { name: 'menu', label: 'Event menu', on: true },
  { name: 'loaded', label: 'Events of a server', on: true },
  { name: 'backgrounds', label: 'Background events', on: true },
  { name: 'own-details', label: 'Own details', on: true },
  { name: 'toolbar-buttons', label: 'Toolbar buttons', on: true },
  { name: 'weekend-free', label: 'No moves to the weekend', on: true },
  { name: 'click-edits', label: 'Click opens the dialog' },
];

const markup = /* html */ `
  <ui-event-calendar label="Team calendar" view="week" data-part="calendar"></ui-event-calendar>
  <p class="event-calendar-playground__last">Double-click an event to edit it, right-click it for its menu.</p>
  <p class="event-calendar-playground__last" role="status">Last event: <output data-part="last">none yet</output></p>
`;

// The playground of the page "Event calendar": the calendar of a made-up team (`team-calendar.ts`), above it a control
// per attribute and per feature an app adds, below it what the element told last.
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

    const setOptions = setUpTeamCalendar(calendar, (text) => {
      last.value = text;
    });

    const onChange = (state: PlaygroundState) => {
      applySettings(calendar, state);
      setOptions(optionsOf(state));
    };

    calendar.before(createControls({ settings, flags, onChange }));
  }
}

function applySettings(calendar: EventCalendarElement, state: PlaygroundState): void {
  const zone = state.setting('time-zone');
  const views = state.setting('views').split(' ') as EventCalendarView[];

  calendar.views = views;

  if (!views.includes(calendar.view)) {
    calendar.view = views[0]!;
  }

  calendar.dayStart = Number(state.setting('day-start'));
  calendar.dayEnd = Number(state.setting('day-end'));
  calendar.minuteStep = Number(state.setting('minute-step'));
  calendar.timeZone = zone === BROWSER_ZONE ? '' : zone;
  calendar.editable = state.flag('editable');
  calendar.creatable = state.flag('creatable');
  calendar.hideWeekends = state.flag('hide-weekends');
  calendar.showWeekNumbers = state.flag('show-week-numbers');
}

const optionsOf = (state: PlaygroundState): TeamCalendarOptions => ({
  menu: state.flag('menu'),
  loaded: state.flag('loaded'),
  backgrounds: state.flag('backgrounds'),
  ownDetails: state.flag('own-details'),
  toolbarButtons: state.flag('toolbar-buttons'),
  clickEdits: state.flag('click-edits'),
  weekendFree: state.flag('weekend-free'),
});

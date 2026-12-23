import { afterEach, describe, expect, it, vi } from 'vitest';

import type { CalendarEvent } from '../../../main/index.js';
import { AppRootElement, EventCalendarElement } from '../../../main/index.js';

customElements.define('test-event-calendar', class extends EventCalendarElement {});
customElements.define('test-calendar-root', class extends AppRootElement {});

const events: readonly CalendarEvent[] = [
  { id: 'fair', title: 'Trade fair', start: '2026-12-22', end: '2026-12-24', fixed: true },
  { id: 'lunch', title: 'Lunch', start: '2026-12-23T12:00', end: '2026-12-23T13:00', description: 'Room 1' },
  { id: 'review', title: 'Review', start: '2026-12-28T10:00' },
];

function mount(markup = 'date="2026-12-23"', set: Partial<EventCalendarElement> = {}): EventCalendarElement {
  document.body.innerHTML = `<test-event-calendar ${markup}></test-event-calendar>`;

  return Object.assign(document.querySelector<EventCalendarElement>('test-event-calendar')!, { events, ...set });
}

const all = (calendar: EventCalendarElement, selector: string) => [
  ...calendar.shadowRoot!.querySelectorAll<HTMLElement>(selector),
];

const one = (calendar: EventCalendarElement, selector: string) => all(calendar, selector)[0]!;
// `Intl` puts thin spaces and ones that do not break between the parts.
const textOf = (element: HTMLElement) => element.textContent.replace(/\s/g, ' ');
const titleOf = (calendar: EventCalendarElement) => textOf(one(calendar, '.title'));
const press = (element: HTMLElement, key: string, init: KeyboardEventInit = {}) =>
  element.dispatchEvent(
    new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, composed: true, ...init }),
  );

afterEach(() => document.body.replaceChildren());

describe('EventCalendarElement', () => {
  it('shows a month with its events, bars across days and times', () => {
    const calendar = mount();

    expect(titleOf(calendar)).toBe('December 2026');
    expect(all(calendar, '.week')).toHaveLength(5);
    expect(all(calendar, '.body .event').map((event) => event.dataset['place']))
      .toEqual(['fair@2026-12-22', 'lunch@2026-12-23', 'review@2026-12-28']);
    expect(one(calendar, '[data-id="lunch"]').getAttribute('aria-label')).toContain('Lunch, ');
  });

  it('shows a week with the whole days on top, a day, and a list', () => {
    const calendar = mount('view="week" date="2026-12-23"');

    expect(titleOf(calendar)).toBe('Dec 20 – 26, 2026');
    expect(all(calendar, '.top .event')).toHaveLength(1);
    expect(all(calendar, '.block')).toHaveLength(1);

    calendar.view = 'day';
    expect(all(calendar, '.column')).toHaveLength(1);

    calendar.view = 'list';
    // The fair on each of its three days.
    expect(all(calendar, '.entry')).toHaveLength(5);

    calendar.events = [];
    expect(one(calendar, '.empty').textContent).not.toBe('');
  });

  it('an event outside the hours extends them', () => {
    const calendar = mount('view="day" date="2026-12-23" day-start="13" day-end="16"');
    const hours = () => [one(calendar, '.hours').dataset['from'], one(calendar, '.hours').dataset['to']];

    expect(hours()).toEqual(['12', '16']);

    calendar.date = '2026-12-21';
    expect(hours()).toEqual(['13', '16']);
  });

  it('the toolbar leads through time and to a view, and says so', () => {
    const calendar = mount();
    const seen: string[] = [];

    calendar.addEventListener('viewchange', () => seen.push(`${calendar.view} ${calendar.date}`));

    const [today, previous, next] = all(calendar, '.toolbar > :first-child, .steps > *') as [
      HTMLElement,
      HTMLElement,
      HTMLElement,
    ];

    next.click();
    previous.click();
    today.click();

    const views = one(calendar, '.views') as HTMLElement & { value: string };

    views.value = 'week';
    views.dispatchEvent(new Event('change', { bubbles: true }));

    const now = Temporal.Now.plainDateISO().toString();

    expect(seen).toEqual(['month 2027-01-01', 'month 2026-12-01', `month ${now}`, `week ${now}`]);
  });

  it('views: only these, none to choose with one', () => {
    const calendar = mount('view="week"', { views: ['week'] });

    expect(all(calendar, '.views')).toHaveLength(0);
  });

  it('a click selects an event and shows its details; canceled, it does not', () => {
    const calendar = mount();
    const toggle = vi.fn();

    calendar.addEventListener('toggle', toggle);
    one(calendar, '[data-id="lunch"]').click();

    expect(calendar.selected).toBe('lunch');
    expect(one(calendar, '.details').matches(':popover-open')).toBe(true);
    expect(one(calendar, '.details').textContent).toContain('Room 1');
    expect(toggle).toHaveBeenCalledOnce();

    calendar.selected = '';
    expect(one(calendar, '.details').matches(':popover-open')).toBe(false);

    calendar.addEventListener('select', (event) => event.preventDefault());
    one(calendar, '[data-id="lunch"]').click();
    expect(calendar.selected).toBe('');
  });

  it('Alt with an arrow moves an event, with Shift its end; canceled, it stays', () => {
    const calendar = mount('view="week" date="2026-12-23" editable');
    const lunch = () => calendar.events.find(({ id }) => id === 'lunch')!;
    const block = () => one(calendar, '[data-id="lunch"]');

    press(block(), 'ArrowDown', { altKey: true });
    expect([lunch().start, lunch().end]).toEqual(['2026-12-23T12:30', '2026-12-23T13:30']);

    press(block(), 'ArrowRight', { altKey: true });
    press(block(), 'ArrowDown', { altKey: true, shiftKey: true });
    expect([lunch().start, lunch().end]).toEqual(['2026-12-24T12:30', '2026-12-24T14:00']);

    calendar.addEventListener('change', (event) => event.preventDefault());
    press(block(), 'ArrowDown', { altKey: true });
    expect(lunch().start).toBe('2026-12-24T12:30');
  });

  it('a fixed event is not moved, nor any without editable', () => {
    const calendar = mount('date="2026-12-23" editable');

    press(one(calendar, '[data-id="fair"]'), 'ArrowRight', { altKey: true });
    calendar.editable = false;
    press(one(calendar, '[data-id="lunch"]'), 'ArrowRight', { altKey: true });

    expect(calendar.events).toBe(events);
  });

  it('the arrows move through the days of a month, Enter chooses one for a new event', () => {
    const calendar = mount('date="2026-11-30" creatable', { events: [] });
    const create = vi.fn();

    calendar.addEventListener('create', ({ detail }) => create(detail));

    const cell = () => one(calendar, '.cell[tabindex="0"]');
    const start = Temporal.PlainDate.from(cell().dataset['cell']!);

    press(cell(), 'ArrowRight');
    press(cell(), 'ArrowDown');
    press(cell(), 'Enter');

    const day = start.add({ days: 8 }).toString();

    expect(create).toHaveBeenCalledWith({ start: day, end: day });
  });

  it('loads the events of the days shown, again on reload, and says when it failed', async () => {
    const signals: AbortSignal[] = [];
    const load = vi.fn(async (_range: unknown, signal: AbortSignal): Promise<readonly CalendarEvent[]> => {
      signals.push(signal);

      return [{ id: 'loaded', title: 'Loaded', start: '2026-12-10' }];
    });
    const calendar = mount(undefined, { load });

    await vi.waitFor(() => expect(all(calendar, '[data-id="loaded"]')).toHaveLength(1));
    expect(load.mock.calls[0]![0]).toEqual({ start: '2026-11-29', end: '2027-01-02' });

    calendar.reload();
    await vi.waitFor(() => expect(load).toHaveBeenCalledTimes(2));

    const error = vi.spyOn(console, 'error').mockImplementation(() => {});

    load.mockRejectedValueOnce(new Error('No server'));
    calendar.date = '2027-02-01';
    await vi.waitFor(() => expect(all(calendar, '.failure')).toHaveLength(1));
    expect(error).toHaveBeenCalled();
    error.mockRestore();

    one(calendar, '.failure > :last-child').click();
    await vi.waitFor(() => expect(all(calendar, '.failure')).toHaveLength(0));
  });

  it('shows a moment in its time zone', () => {
    const calendar = mount('view="day" date="2026-12-23" time-zone="Asia/Tokyo"', {
      events: [{ id: 'call', title: 'Call', start: '2026-12-23T00:00:00Z' }],
    });

    expect(textOf(one(calendar, '.block .event-time'))).toBe('9:00 – 10:00 AM');
  });

  it('a color that is none, or more than one, is left out', () => {
    const calendar = mount(undefined, {
      events: [{ id: 'a', title: 'A', start: '2026-12-23', color: 'red; position: fixed' }],
    });

    expect(one(calendar, '[data-id="a"]').style.position).toBe('');
  });

  it('an invalid attribute is the default, an invalid property throws', () => {
    const calendar = mount('view="year" minute-step="7" date="soon" time-zone="Mars"');

    expect([calendar.view, calendar.minuteStep, calendar.date, calendar.timeZone]).toEqual(['month', 30, '', '']);
    expect(() => calendar.minuteStep = 7).toThrow(RangeError);
    expect(() => calendar.date = '2026-02-30').toThrow(RangeError);
    expect(() => calendar.dayEnd = 25).toThrow(RangeError);
  });

  it('has the texts and the formats of its provider\'s language', () => {
    const calendar = mount();
    const root = document.createElement('test-calendar-root') as AppRootElement;

    root.i18n = {
      currentLocale: () => 'de-DE',
      translate: (_namespace, key) => (key === 'calendarToday' ? 'Heute' : null),
      onChange: () => () => {},
    };
    document.body.append(root);
    root.append(calendar);

    expect(one(calendar, '.toolbar').textContent).toContain('Heute');
    expect(titleOf(calendar)).toBe('Dezember 2026');
    expect(one(calendar, '.head').textContent).toBe('Mo');
  });
});

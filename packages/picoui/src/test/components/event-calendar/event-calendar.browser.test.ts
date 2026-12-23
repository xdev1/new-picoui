import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { cdp, page, userEvent } from 'vitest/browser';

import type { CalendarEvent } from '../../../main/index.js';
import { EventCalendarElement } from '../../../main/index.js';

customElements.define('browser-event-calendar', class extends EventCalendarElement {});

const events: readonly CalendarEvent[] = [
  { id: 'fair', title: 'Trade fair', start: '2026-12-21', end: '2026-12-22' },
  { id: 'lunch', title: 'Lunch', start: '2026-12-23T12:00', end: '2026-12-23T13:00' },
  { id: 'fixed', title: 'Board', start: '2026-12-24T12:00', end: '2026-12-24T13:00', fixed: true },
];

function mount(set: Partial<EventCalendarElement> = {}): EventCalendarElement {
  const calendar = document.createElement('browser-event-calendar') as EventCalendarElement;

  Object.assign(calendar.style, { width: '900px', height: '600px' });
  Object.assign(calendar, { events, view: 'week', date: '2026-12-23', editable: true, creatable: true, ...set });
  document.body.replaceChildren(calendar);

  return calendar;
}

const all = (calendar: EventCalendarElement, selector: string) => [
  ...calendar.shadowRoot!.querySelectorAll<HTMLElement>(selector),
];

const one = (calendar: EventCalendarElement, selector: string) => all(calendar, selector)[0]!;
const eventOf = (calendar: EventCalendarElement, id: string) => calendar.events.find((event) => event.id === id)!;
const isOpen = (calendar: EventCalendarElement, selector: string) => one(calendar, selector).matches(':popover-open');
const settle = () => new Promise((resolve) => setTimeout(resolve, 50));

// The middle of an element, or a share of its height.
function pointOf(element: HTMLElement, share = 0.5): [x: number, y: number] {
  const { left, top, width, height } = element.getBoundingClientRect();

  return [left + width / 2, top + height * share];
}

// A time in a day's hours.
function timeAt(calendar: EventCalendarElement, day: string, hour: number): [x: number, y: number] {
  return pointOf(one(calendar, `.column[data-cell="${day}"]`), hour / 24);
}

// The pointer, by events of a script: a press at a point, over others, up at the last one.
async function drag(calendar: EventCalendarElement, ...points: readonly [x: number, y: number][]): Promise<void> {
  const root = calendar.shadowRoot!;
  const fire = (type: string, [clientX, clientY]: readonly [number, number]) =>
    (root.elementFromPoint(clientX, clientY) ?? document.body).dispatchEvent(
      new PointerEvent(type, { clientX, clientY, pointerId: 1, button: 0, bubbles: true, composed: true }),
    );

  fire('pointerdown', points[0]!);
  points.slice(1).forEach((point) => fire('pointermove', point));
  fire('pointerup', points.at(-1)!);
  await settle();
}

// The pointer reaches only what is in the window.
beforeAll(() => page.viewport(1000, 800));

afterEach(() => document.body.replaceChildren());

describe('EventCalendarElement in the browser', () => {
  it('starts in the morning, and fills its height with few hours', () => {
    const calendar = mount();
    const scroller = one(calendar, '.scroller');
    const hour = one(calendar, '.hours').clientHeight / 24;

    expect(scroller.scrollTop).toBeCloseTo(7 * hour, -1);

    const short = mount({ dayStart: 11, dayEnd: 14 });

    expect(one(short, '.scroller').scrollHeight).toBe(one(short, '.scroller').clientHeight);
    expect(one(short, '.hours').getBoundingClientRect().bottom)
      .toBeCloseTo(one(short, '.scroller').getBoundingClientRect().bottom, 0);
  });

  it('moves an event to another day and time, held where it was grabbed', async () => {
    const calendar = mount();
    const change = vi.fn();

    calendar.addEventListener('change', ({ detail }) => change(detail.previous.start, detail.event.start));
    await drag(calendar, pointOf(one(calendar, '[data-id="lunch"]')), timeAt(calendar, '2026-12-22', 10.5));

    expect(eventOf(calendar, 'lunch')).toMatchObject({ start: '2026-12-22T10:00', end: '2026-12-22T11:00' });
    expect(change).toHaveBeenCalledExactlyOnceWith('2026-12-23T12:00', '2026-12-22T10:00');
    expect(calendar.selected).toBe('');
  });

  it('moves a time to the whole days, and back', async () => {
    const calendar = mount();

    await drag(
      calendar,
      pointOf(one(calendar, '[data-id="lunch"]')),
      pointOf(one(calendar, '.cell[data-cell="2026-12-25"]')),
    );
    expect(eventOf(calendar, 'lunch')).toMatchObject({ start: '2026-12-25', end: '2026-12-25' });

    await drag(calendar, pointOf(one(calendar, '[data-id="lunch"]')), timeAt(calendar, '2026-12-25', 9));
    expect(eventOf(calendar, 'lunch')).toMatchObject({ start: '2026-12-25T09:00', end: '2026-12-25T10:00' });
  });

  it('resizes an event, never shorter than a step; a fixed one stays', async () => {
    const calendar = mount({ minuteStep: 15 });
    const grip = () => pointOf(one(calendar, '[data-id="lunch"] [data-resize]'));

    await drag(calendar, grip(), timeAt(calendar, '2026-12-23', 14.25));
    expect(eventOf(calendar, 'lunch').end).toBe('2026-12-23T14:15');

    await drag(calendar, grip(), timeAt(calendar, '2026-12-23', 9));
    expect(eventOf(calendar, 'lunch').end).toBe('2026-12-23T12:15');

    await drag(calendar, pointOf(one(calendar, '[data-id="fixed"]')), timeAt(calendar, '2026-12-22', 10));
    expect(eventOf(calendar, 'fixed').start).toBe('2026-12-24T12:00');
  });

  it('Escape gives up a drag', async () => {
    const calendar = mount();
    const lunch = one(calendar, '[data-id="lunch"]');
    const [clientX, clientY] = pointOf(lunch);
    const init = { pointerId: 1, button: 0, bubbles: true, composed: true };

    lunch.dispatchEvent(new PointerEvent('pointerdown', { ...init, clientX, clientY }));
    lunch.dispatchEvent(new PointerEvent('pointermove', { ...init, clientX: clientX - 150, clientY }));
    await settle();
    expect(one(calendar, '[data-dragged]').dataset['place']).toBe('lunch@2026-12-22');

    await userEvent.keyboard('{Escape}');
    expect(all(calendar, '[data-dragged]')).toHaveLength(0);
    window.dispatchEvent(new PointerEvent('pointerup', { ...init, clientX, clientY }));
    expect(calendar.events).toBe(events);
  });

  it('chooses a stretch of time, an hour by a press, and days of the month', async () => {
    const calendar = mount();
    const create = vi.fn();

    calendar.addEventListener('create', ({ detail }) => create(detail.start, detail.end));

    await drag(calendar, timeAt(calendar, '2026-12-22', 11.1), timeAt(calendar, '2026-12-22', 9.2));
    expect(create).toHaveBeenLastCalledWith('2026-12-22T09:00', '2026-12-22T11:30');

    await drag(calendar, timeAt(calendar, '2026-12-22', 9.1));
    expect(create).toHaveBeenLastCalledWith('2026-12-22T09:00', '2026-12-22T10:00');

    calendar.view = 'month';
    await drag(
      calendar,
      pointOf(one(calendar, '.cell[data-cell="2026-12-08"]')),
      pointOf(one(calendar, '.cell[data-cell="2026-12-10"]')),
    );
    expect(create).toHaveBeenLastCalledWith('2026-12-08', '2026-12-10');
    expect(calendar.events).toBe(events);
  });

  it('shows the details of an event the app made and selected in `create`, with a real pointer', async () => {
    const calendar = mount();

    calendar.addEventListener('create', ({ detail }) => {
      calendar.events = [...calendar.events, { id: 'new', title: 'New', ...detail }];
      calendar.selected = 'new';
    });

    const [x, y] = timeAt(calendar, '2026-12-22', 10.1);
    const frame = window.frameElement?.getBoundingClientRect() ?? { left: 0, top: 0 };
    const mouse = (type: string, to: number) =>
      cdp().send('Input.dispatchMouseEvent', {
        type,
        x: x + frame.left,
        y: to + frame.top,
        button: 'left',
        buttons: type === 'mouseReleased' ? 0 : 1,
        clickCount: 1,
      } as never);

    await mouse('mousePressed', y);
    await mouse('mouseMoved', y + 60);
    await mouse('mouseReleased', y + 60);
    await settle();

    expect([calendar.selected, isOpen(calendar, '.details')]).toEqual(['new', true]);
  });

  it('Escape closes the details, the app hears it once; another event takes them over', async () => {
    const calendar = mount();
    const toggle = vi.fn();

    calendar.addEventListener('toggle', () => toggle(calendar.selected));

    await userEvent.click(one(calendar, '[data-id="lunch"]'));
    await userEvent.click(one(calendar, '[data-id="fair"]'));
    await settle();
    expect([calendar.selected, isOpen(calendar, '.details')]).toEqual(['fair', true]);

    toggle.mockClear();
    await userEvent.keyboard('{Escape}');
    await settle();
    expect(isOpen(calendar, '.details')).toBe(false);
    expect(toggle.mock.calls).toEqual([['']]);

    // A second click on an event closes them too.
    await userEvent.click(one(calendar, '[data-id="lunch"]'));
    await userEvent.click(one(calendar, '[data-id="lunch"]'));
    await settle();
    expect([calendar.selected, isOpen(calendar, '.details')]).toEqual(['', false]);
  });

  it('a day of the month with more events than fit shows all of them in a popover', async () => {
    const many = Array.from({ length: 9 }, (_, index): CalendarEvent => ({
      id: `${index}`,
      title: `Event ${index}`,
      start: `2026-12-23T1${index}:00`,
    }));
    const calendar = mount({ view: 'month', events: many });

    await settle();

    const shown = all(calendar, '.body .event').length;
    const more = one(calendar, '.more');

    expect(shown).toBeGreaterThan(0);
    expect(more.textContent).toBe(`+${9 - shown} more`);

    await userEvent.click(more);
    await settle();
    expect(isOpen(calendar, '.day-popup')).toBe(true);
    expect(all(calendar, '.day-popup .event')).toHaveLength(9);

    // Its details beside it: the list stays.
    await userEvent.click(all(calendar, '.day-popup .event').at(-1)!);
    await settle();
    expect([isOpen(calendar, '.day-popup'), isOpen(calendar, '.details'), calendar.selected]).toEqual([
      true,
      true,
      '8',
    ]);
  });

  it('today\'s number has the text color of the accent, in the week as in the month', () => {
    const colorIn = (view: 'month' | 'week') => {
      const number = one(mount({ view, date: '' }), '[data-today] > .day-number');

      return getComputedStyle(number).color;
    };

    expect(colorIn('week')).toBe(colorIn('month'));
    expect(colorIn('week')).toBe('rgb(255, 255, 255)');
  });

  it('an event has a menu: by a right click, by Shift+F10 and in its details', async () => {
    const onSelect = vi.fn();
    const eventMenu = vi.fn((event: CalendarEvent) =>
      event.fixed === true ? [] : [{ label: `Delete ${event.title}`, onSelect: () => onSelect(event.id) }]
    );
    const calendar = mount({ eventMenu });

    // The items of the menu that shows, in the shadow root of its host.
    const itemsIn = (host: string) =>
      [...one(calendar, host).shadowRoot!.querySelectorAll<HTMLElement>('[role="menuitem"]')]
        .filter((item) => item.checkVisibility());

    const contextItems = () => itemsIn(':has(> .calendar)');

    await userEvent.click(one(calendar, '[data-id="lunch"]'), { button: 'right' });
    expect(contextItems().map((item) => item.textContent)).toEqual(['Delete Lunch']);
    expect([calendar.selected, calendar.events]).toEqual(['', events]);
    await userEvent.click(contextItems()[0]!);
    expect(onSelect).toHaveBeenLastCalledWith('lunch');

    // None for an event without entries, nor for a free place: the browser's own menu.
    for (const place of ['[data-id="fixed"]', '.column[data-cell="2026-12-25"]']) {
      const event = new MouseEvent('contextmenu', { button: 2, bubbles: true, cancelable: true, composed: true });

      one(calendar, place).dispatchEvent(event);
      expect([event.defaultPrevented, contextItems().length]).toEqual([false, 0]);
    }

    one(calendar, '[data-id="fair"]').focus();
    await userEvent.keyboard('{Shift>}{F10}{/Shift}');
    expect(contextItems().map((item) => item.textContent)).toEqual(['Delete Trade fair']);
    await userEvent.keyboard('{Escape}');

    await userEvent.click(one(calendar, '[data-id="lunch"]'));
    await userEvent.click(one(calendar, '.details-menu'));
    expect(isOpen(calendar, '.details')).toBe(true);
    await userEvent.click(itemsIn('.details-menu')[0]!);
    expect(onSelect).toHaveBeenCalledTimes(2);

    calendar.selected = 'fixed';
    expect(all(calendar, '.details-menu')).toHaveLength(0);
  });

  it('in a narrow calendar the views are a menu', () => {
    const calendar = mount();
    const shows = (selector: string) => one(calendar, selector).checkVisibility();

    expect([shows('.views'), shows('.views-menu')]).toEqual([true, false]);
    calendar.style.width = '400px';
    expect([shows('.views'), shows('.views-menu')]).toEqual([false, true]);
  });

  it('the keyboard moves through the events, and keeps the focus on a moved one', async () => {
    const calendar = mount();

    one(calendar, '.event[tabindex="0"]').focus();
    await userEvent.keyboard('{ArrowRight}');

    const focused = () => (calendar.shadowRoot!.activeElement as HTMLElement).dataset['id'];

    expect(focused()).toBe('lunch');
    await userEvent.keyboard('{Alt>}{ArrowLeft}{/Alt}');
    expect([focused(), eventOf(calendar, 'lunch').start]).toEqual(['lunch', '2026-12-22T12:00']);

    // Out of the week: the calendar follows.
    await userEvent.keyboard('{Alt>}{ArrowLeft}{ArrowLeft}{ArrowLeft}{/Alt}');
    expect([calendar.date, focused()]).toEqual(['2026-12-19', 'lunch']);
  });
});

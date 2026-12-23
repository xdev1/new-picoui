import { act, render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import type { CalendarEvent, EventCalendarElement } from '../../main/index.js';
import { EventCalendar } from '../../main/react/index.js';

const events: readonly CalendarEvent[] = [
  { id: 'lunch', title: 'Lunch', start: '2026-12-23T12:00', end: '2026-12-23T13:00' },
];

const settle = () => act(() => new Promise((resolve) => setTimeout(resolve)));

describe('EventCalendar', () => {
  it('sets its props, and leaves to the user what is not given', async () => {
    const { container, rerender } = render(
      <EventCalendar date="2026-12-23" events={events} minuteStep={15} editable />,
    );
    const calendar = container.firstElementChild as EventCalendarElement;

    expect([calendar.date, calendar.minuteStep, calendar.editable, calendar.view])
      .toEqual(['2026-12-23', 15, true, 'month']);
    expect(calendar.events).toBe(events);

    calendar.view = 'week';
    calendar.selected = 'lunch';
    rerender(<EventCalendar date="2026-12-23" events={events} />);
    await settle();

    expect([calendar.minuteStep, calendar.editable, calendar.view, calendar.selected])
      .toEqual([30, false, 'week', 'lunch']);
  });

  it('gives its callbacks plain values', async () => {
    const onSelect = vi.fn();
    const onToggle = vi.fn();
    const onChange = vi.fn();
    const onViewChange = vi.fn();

    const { container } = render(
      <EventCalendar
        date="2026-12-23"
        events={events}
        editable
        onSelect={onSelect}
        onToggle={onToggle}
        onChange={onChange}
        onViewChange={onViewChange}
      />,
    );
    const calendar = container.firstElementChild as EventCalendarElement;
    const lunch = () => calendar.shadowRoot!.querySelector<HTMLElement>('[data-id="lunch"]')!;

    act(() => lunch().click());
    expect(onSelect).toHaveBeenCalledWith('lunch', expect.any(CustomEvent));
    expect(onToggle).toHaveBeenCalledWith('lunch');

    act(() => {
      lunch().dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', altKey: true, bubbles: true }));
    });
    expect(onChange).toHaveBeenCalledWith(
      { ...events[0], start: '2026-12-24T12:00', end: '2026-12-24T13:00' },
      events[0],
    );

    act(() => calendar.shadowRoot!.querySelector<HTMLElement>('.steps > :last-child')!.click());
    expect(onViewChange).toHaveBeenCalledWith('month', '2027-01-01');
  });

  it('renders the app\'s content into its slots', async () => {
    const { container } = render(
      <EventCalendar details={<b>Lunch</b>} detailsActions={<i>Edit</i>} actions={<u>New</u>} />,
    );

    await settle();

    const slotOf = (selector: string) => container.querySelector(selector)!.parentElement!.slot;

    expect([slotOf('b'), slotOf('i'), slotOf('u')]).toEqual(['details', 'details-actions', 'actions']);
  });
});

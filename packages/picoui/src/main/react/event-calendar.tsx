import type { ReactNode } from 'react';

import { createRegistry } from '../components/shared/registry.js';
import { constant } from '../components/shared/utils.js';
import type {
  CalendarChangeDetail,
  CalendarCreateDetail,
  CalendarEvent,
  CalendarSelectDetail,
  EventCalendarView,
} from '../index.js';
import { EventCalendarElement } from '../index.js';
import type { EventCalendarProps } from './api/index.js';
import { rowSlot } from './row-slot.js';
import { setChanged, useUiElement } from './use-ui-element.js';

export { EventCalendar };

// One array each, so an unchanged prop is no change.
const noEvents = constant<readonly CalendarEvent[]>([]);
const allViews = constant<readonly EventCalendarView[]>(['month', 'week', 'day', 'list']);

// The props that become properties of the element, with the value for "not set".
const propertyDefaults = constant(
  {
    load: null,
    eventMenu: null,
    views: allViews,
    editable: false,
    creatable: false,
    dayStart: 0,
    dayEnd: 24,
    minuteStep: 30,
    hideWeekends: false,
    showWeekNumbers: false,
    timeZone: '',
    label: '',
  } as const satisfies Partial<Record<keyof EventCalendarElement, unknown>>,
);

const tagOf = createRegistry('event-calendar', () => class extends EventCalendarElement {});

/**
 * The React component of the event calendar (`EventCalendarElement`): a month, a week, a day or a list of events, which
 * the user may choose, move and resize. Its element class is registered on the first render on the client, under a
 * tag of its own (`internal-event-calendar-1`, …); on the server it renders nothing.
 */
function EventCalendar(props: EventCalendarProps): ReactNode {
  const { details, detailsActions, actions, onSelect, onToggle, onCreate, onChange, onViewChange, ...others } = props;
  const { events = noEvents, view, date, selected } = others;

  const render = useUiElement<EventCalendarElement>(tagOf, others, {
    properties: propertyDefaults,
    // Controlled only when given: else the element keeps what the user did.
    sync: (element) => {
      setChanged(element, 'events', events);

      if (view !== undefined) {
        setChanged(element, 'view', view);
      }

      if (date !== undefined) {
        setChanged(element, 'date', date);
      }

      if (selected !== undefined) {
        setChanged(element, 'selected', selected);
      }
    },
    events: {
      select: (_element, event) => onSelect?.((event as CustomEvent<CalendarSelectDetail>).detail.id, event),
      toggle: (element) => onToggle?.(element.selected),
      create: (_element, event) => onCreate?.((event as CustomEvent<CalendarCreateDetail>).detail),
      change: (_element, event) => {
        const { event: changed, previous } = (event as CustomEvent<CalendarChangeDetail>).detail;

        onChange?.(changed, previous);
      },
      viewchange: (element) => onViewChange?.(element.view, element.date),
    },
  });

  return render(
    rowSlot('actions', actions),
    details === undefined || details === null || details === false
      ? null
      : <div slot="details" key="details">{details}</div>,
    rowSlot('details-actions', detailsActions),
  );
}

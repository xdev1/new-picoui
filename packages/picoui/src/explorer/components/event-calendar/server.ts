import type { CalendarEvent, CalendarRange } from '../../../main/index.js';
import { colors } from './data.js';

export { loadEvents };

const DELAY = 600;

/** A made-up server's events of some days, after a moment: a stand-up on every working day, a review every Thursday. */
async function loadEvents({ start, end }: CalendarRange, signal: AbortSignal): Promise<readonly CalendarEvent[]> {
  await new Promise((resolve, reject) => {
    setTimeout(resolve, DELAY);
    signal.addEventListener('abort', () => reject(signal.reason));
  });

  const events: CalendarEvent[] = [];
  const last = Temporal.PlainDate.from(end);

  for (
    let day = Temporal.PlainDate.from(start);
    Temporal.PlainDate.compare(day, last) <= 0;
    day = day.add({ days: 1 })
  ) {
    if (day.dayOfWeek <= 5) {
      events.push({
        id: `standup-${day}`,
        title: 'Stand-up',
        start: `${day}T09:00`,
        end: `${day}T09:30`,
      });
    }

    if (day.dayOfWeek === 4) {
      events.push({
        id: `review-${day}`,
        title: 'Review',
        start: `${day}T14:00`,
        end: `${day}T15:30`,
        color: colors.violet,
      });
    }
  }

  return events;
}

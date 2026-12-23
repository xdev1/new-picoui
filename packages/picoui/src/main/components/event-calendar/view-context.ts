import type { createLocalizer } from '../shared/texts.js';
import type { PlacedEvent } from './dates.js';
import type { CalendarFormats } from './formats.js';

export type { ViewContext };

/** What every view of the calendar needs beside its events. */
type ViewContext = {
  readonly text: ReturnType<typeof createLocalizer>;
  readonly formats: CalendarFormats;
  /** The time in the calendar's time zone. */
  readonly now: Temporal.PlainDateTime;
  readonly weekend: readonly number[];
  readonly selected: string;
  readonly creatable: boolean;
  /** Whether the day view may be opened from a day. */
  readonly opensDays: boolean;
  readonly isEditable: (placed: PlacedEvent) => boolean;
  /** Whether the event is the one the pointer drags. */
  readonly isDragged: (placed: PlacedEvent) => boolean;
};

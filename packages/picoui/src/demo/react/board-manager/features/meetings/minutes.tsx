import { Text } from '../../shared/ui/layout.js';

export { MinutesText };

// The minutes of an agenda item: a plain text (`AgendaItem.minutes`, `''` for none), written in a textarea and shown
// with its line breaks.

// The minutes, read-only (the minutes tab, an item's detail row); `empty` when there are none.
function MinutesText({ minutes, empty }: { minutes: string; empty: string }) {
  return minutes.trim() === ''
    ? <Text size="sm" dimmed>{empty}</Text>
    : <div className="board-manager__minutes-text">{minutes}</div>;
}

import type { CalendarItem, CalendarSheet } from '../core/calendar.js';
import type { Position } from './positions.js';
import { positionId, shiftItem, shiftSheet } from './positions.js';

export type { KeyMoveContext };
export { keyMove };

// What a key's move needs of the view.
type KeyMoveContext = {
  // Whether an item has a cell of its own (not hidden as an adjacent day).
  isShown: (item: CalendarItem) => boolean;
  // The sheet at a position, also off the shown ones; `null` past the min. or max.
  sheetAt: (year: number, month: number) => CalendarSheet | null;
  // The year sheet's items are quarters.
  quarters: boolean;
};

// How far a key looks for an enabled item (a year of days, for Shift+Page Down past the max. date).
const MAX_KEY_STEPS = 400;

// The keyboard of WAI-ARIA's date picker: where a key moves from the item at `index` of `sheet`. The arrows by one item
// (left and right flipped right to left), Home and End to the row's ends, Page Up and Page Down by a sheet (with Shift
// a year in the month view). Never to a disabled item: an arrow skips them, a page goes back towards the start from
// one (to the max. date, to the Friday). `undefined`: no move (another key, or none found).
function keyMove(
  event: KeyboardEvent,
  sheet: CalendarSheet,
  index: number,
  rightToLeft: boolean,
  context: KeyMoveContext,
): Position | undefined {
  const item = sheet.items[index];

  if (item === undefined) {
    return undefined;
  }

  const columns = sheet.columnCount;
  const forward = rightToLeft ? -1 : 1;
  const rowStart = index - (index % columns);

  const enabledInRow = sheet.items.slice(rowStart, rowStart + columns)
    .filter((each) => context.isShown(each) && !each.disabled);

  const step = (units: number) => nextEnabled(shiftItem(item, units, context.quarters), units, context);
  const page = (direction: 1 | -1) => nextEnabled(shiftSheet(item, direction, event.shiftKey), -direction, context);

  const moves: Readonly<Record<string, () => Position | undefined>> = {
    ArrowLeft: () => step(-forward),
    ArrowRight: () => step(forward),
    ArrowUp: () => step(-columns),
    ArrowDown: () => step(columns),
    Home: () => enabledInRow[0],
    End: () => enabledInRow.at(-1),
    PageUp: () => page(-1),
    PageDown: () => page(1),
  };

  return moves[event.key]?.();
}

// The first enabled item from `from` on, `units` at a time; none within `MAX_KEY_STEPS` (past the min. or max., a
// column of disabled weekends): `undefined`. Whether an item off the shown sheets is enabled, its sheet says, built
// once for the question.
function nextEnabled(from: Position, units: number, context: KeyMoveContext): Position | undefined {
  const sheets = new Map<string, CalendarSheet | null>();
  let position = from;

  for (let count = 0; count < MAX_KEY_STEPS; count++) {
    const sheetKey = `${position.year}:${position.month ?? 1}`;

    if (!sheets.has(sheetKey)) {
      sheets.set(sheetKey, context.sheetAt(position.year, position.month ?? 1));
    }

    const id = positionId(position);
    const item = sheets.get(sheetKey)?.items.find((each) => !each.adjacent && positionId(each) === id);

    if (item !== undefined && !item.disabled) {
      return position;
    }

    position = shiftItem(position, units, context.quarters);
  }

  return undefined;
}

export type { TimelineEntry, TimelineOwner };
export { syncEntries, syncEntry, wideMarkers };

// What a timeline and its items say to each other (no entry exports the symbols). An item knows no tag: its parent
// is a timeline when it has `[wideMarkers]` (whether one of its items has an icon: then all of them have the wide
// marker's room, so their markers are on one line). An item tells its timeline when its icon comes or goes
// (`[syncEntries]`), and the timeline its items (`[syncEntry]`).
const wideMarkers = Symbol('wideMarkers');

const syncEntries = Symbol('syncEntries');

const syncEntry = Symbol('syncEntry');

type TimelineOwner = { [wideMarkers]: () => boolean; [syncEntries]: () => void };

type TimelineEntry = { [syncEntry]: () => void };

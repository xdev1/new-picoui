# The timeline

- `TimelineElement` (`<ui-timeline>`): what happened, entry by entry, each a marker on one line from top to bottom:
  a record's history, the steps of an order, an activity feed. Only a display. Its entries are its item elements,
  `TimelineItemElement` (`<ui-timeline-item>`; its direct children), in the order the app gives them (the newest
  first or last: the app's).
- Only item elements, no `items` property: an entry's content is the app's, not data of the timeline's.
- An item: `heading` (an attribute, reflected: what happened, bold), `time` (an attribute, reflected: when, as the
  app writes it, "Today, 2:30 PM"; a muted small text at the end of the heading's line, below it where both do not
  fit) and, as its content (the default slot), anything more: a text, a link, a card. The element formats no
  date: only the app knows whether it is "3 days ago" or a date.
- The marker: a dot, in the color of the item's `tone` (`TimelineTone`, the badge's tones, `neutral` by default:
  muted; reflected; an invalid attribute is the default, an invalid property throws a `RangeError`).
  - The slot `icon`: what the marker shows (an icon, a small avatar), in a larger marker (`1.75em`) on a light tint
    of the tone's color, the icon in that color. An `<svg>` or `<img>` there has the icons' size (`1em`), anything
    else brings its own.
  - In a timeline where an item has an icon, every item has the larger marker's room, a dot in its middle: the
    markers are on one line. The timeline says so (`timeline/item-channel.ts`, internal symbols: an item knows no
    tag, and tells its timeline when its icon comes or goes); an item outside a timeline goes by itself.
  - A marker is beside its heading's line, at the item's top.
- The line: each item draws its part, from below its marker to the next item's (`2px`, `dividerColor`, a small gap
  to the markers), through the room between two items (`1em`, the item's own). The last item has none, and no
  room below it.
- Vertical, the line at the start edge. No font size of the app's: the texts have the theme's `fontSize`.
- For assistive tech a list of items (`role="list"`, `role="listitem"` of their internals), the list named by its
  `label` (an attribute, reflected); an item is read as its heading, its time, its content. The marker is
  decoration: the text says what the tone means, not the color alone.
- The look from the package's theme, no keys of its own. Parts: the timeline's `timeline`; the item's `marker`,
  `connector`, `heading`, `time`, `body`. No texts.
- Not in it: a horizontal timeline, entries on alternating sides, a column on the other side of the line, entries
  up to an index highlighted (the progress of steps is another component), dashed lines, sizes to set, entries
  loaded while scrolling, a click of an entry, until a page needs them.
- React: `Timeline` (`label`, `children`, `ref`) and `TimelineItem` (`heading`, `time`, `tone`; `icon`: a
  `ReactNode` in a `<span slot="icon">`; `children`, `ref`); on the server only their children. Vue: the same two,
  the item's slot `icon`.
- Tests: `src/test/components/timeline/` (`timeline.test.ts`; `timeline.browser.test.ts`: the markers on one line,
  the line between them), `src/test/react/timeline.test.tsx`, `src/test/vue/elements.test.ts`. Explorer: the page
  "Timeline" in "Data" (`src/explorer/components/timeline/timeline.md`, see "Pages written in Markdown").

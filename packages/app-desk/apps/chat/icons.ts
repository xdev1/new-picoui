export { icons };

// A line icon as a CSS image, from the content of its SVG (24 by 24); drawn in the color of its place.
const line = (content: string) =>
  `url("data:image/svg+xml,${
    encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="black" stroke-width="1.75" `
        + `stroke-linecap="round" stroke-linejoin="round">${content}</svg>`,
    )
  }")`;

/** The app's icons: its own, its channels', its actions'. */
const icons = {
  app: line(
    '<path d="M8 9h8M8 13h6M18 4a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3h-5l-5 3v-3H6a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3z"/>',
  ),
  // "Chats" in the rail: two bubbles, so it differs from the app's own icon above it.
  chats: line(
    '<path d="m21 14-3-3h-7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h9a1 1 0 0 1 1 1z"/>'
      + '<path d="M14 15v2a1 1 0 0 1-1 1H6l-3 3V11a1 1 0 0 1 1-1h2"/>',
  ),
  // The same while something is unread: with a dot at its corner.
  unread: line(
    '<path d="M21 10v4l-3-3h-7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h4"/>'
      + '<path d="M14 15v2a1 1 0 0 1-1 1H6l-3 3V11a1 1 0 0 1 1-1h2"/>'
      + '<circle cx="19.5" cy="4.5" r="3" fill="black"/>',
  ),
  public: line('<path d="M5 9h14M5 15h14M11 4 7 20M17 4l-4 16"/>'),
  private: line(
    '<path d="M5 13a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2zM8 11V7a4 4 0 1 1 8 0v4"/>',
  ),
  // A direct channel's: whether the other one has Chat open.
  online: line('<circle cx="12" cy="12" r="5" fill="black"/>'),
  offline: line('<circle cx="12" cy="12" r="5"/>'),
  add: line('<path d="M12 5v14M5 12h14"/>'),
  search: line('<path d="M3 10a7 7 0 1 0 14 0a7 7 0 1 0-14 0M21 21l-6-6"/>'),
  // Three lines, each shorter: a list that is narrowed. No funnel, and not the magnifier of a search.
  filter: line('<path d="M4 7h16M7 12h10M10 17h4"/>'),
  write: line('<path d="M4 20h4L18.5 9.5a2.83 2.83 0 0 0-4-4L4 16v4M13.5 6.5l4 4"/>'),
  send: line('<path d="M10 14 21 3M21 3l-6.5 18a.55.55 0 0 1-1 0L10 14l-7-3.5a.55.55 0 0 1 0-1z"/>'),
  members: line(
    '<path d="M5 7a4 4 0 1 0 8 0a4 4 0 1 0-8 0M3 21v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2M16 3.13a4 4 0 0 1 0 7.75'
      + 'M21 21v-2a4 4 0 0 0-3-3.85"/>',
  ),
  leave: line(
    '<path d="M14 8V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h7a2 2 0 0 0 2-2v-2M9 12h12M18 9l3 3-3 3"/>',
  ),
  trash: line(
    '<path d="M4 7h16M10 11v6M14 11v6M5 7l1 12a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2l1-12M9 7V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v3"/>',
  ),
  // The large dots: a small circle each, not a point of the line.
  more: line(
    '<path d="M4 12a1 1 0 1 0 2 0a1 1 0 1 0-2 0M11 12a1 1 0 1 0 2 0a1 1 0 1 0-2 0M18 12a1 1 0 1 0 2 0a1 1 0 1 0-2 0"/>',
  ),
  down: line('<path d="M12 5v14M6 13l6 6 6-6"/>'),
  // A favorite conversation, and one that is none yet.
  favorite: line(
    '<path fill="black" d="m12 17.75-6.172 3.245 1.179-6.873-5-4.867 6.9-1 3.086-6.253 3.086 6.253 6.9 1-5 4.867 1.179 6.873z"/>',
  ),
  noFavorite: line(
    '<path d="m12 17.75-6.172 3.245 1.179-6.873-5-4.867 6.9-1 3.086-6.253 3.086 6.253 6.9 1-5 4.867 1.179 6.873z"/>',
  ),
  // The user's threads: a line that turns to a reply.
  threads: line('<path d="M6 5v7a3 3 0 0 0 3 3h10M15 11l4 4-4 4"/>'),
  // A reply in a message's thread.
  reply: line('<path d="M9 14 4 9l5-5M4 9h10a6 6 0 0 1 6 6v5"/>'),
  copy: line(
    '<path d="M8 10a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-8a2 2 0 0 1-2-2zM16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
  ),
  close: line('<path d="M18 6 6 18M6 6l12 12"/>'),
};

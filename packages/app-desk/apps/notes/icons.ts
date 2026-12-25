export { icons };

// A line icon as a CSS image, from the content of its SVG (24 by 24); drawn in the color of its place.
const line = (content: string) =>
  `url("data:image/svg+xml,${
    encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="black" stroke-width="1.75" `
        + `stroke-linecap="round" stroke-linejoin="round">${content}</svg>`,
    )
  }")`;

const starPath = 'M12 17.75l-6.17 3.25 1.18-6.87-5-4.87 6.9-1 3.09-6.26 3.09 6.26 6.9 1-5 4.87 1.18 6.87z';

const trashPath =
  'M4 7h16M10 11v6M14 11v6M5 7l1 12a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2l1-12M9 7V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v3';

/** The app's icons: its own, its views', its actions'. */
const icons = {
  app: line('<path d="M5 5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2zM9 7h6M9 11h6M9 15h4"/>'),
  notes: line('<path d="M13 20l7-7M13 20v-6a1 1 0 0 1 1-1h6V5a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2z"/>'),
  recent: line('<path d="M12 8v4l2 2M3.05 11a9 9 0 1 1 .5 4M3 20v-5h5"/>'),
  favorites: line(`<path d="${starPath}"/>`),
  trash: line(`<path d="${trashPath}"/>`),
  categories: line('<path d="M9 6h11M12 12h8M15 18h5M5 6v.01M8 12v.01M11 18v.01"/>'),
  category: line('<path d="M5 4h4l3 3h7a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2"/>'),
  all: line('<path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z"/>'),
  add: line('<path d="M12 5v14M5 12h14"/>'),
  rename: line('<path d="M4 20h4L18.5 9.5a2.83 2.83 0 0 0-4-4L4 16v4M13.5 6.5l4 4"/>'),
  move: line(
    '<path d="M5 4h4l3 3h7a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2M9 13h6M13 11l2 2-2 2"/>',
  ),
  restore: line('<path d="M9 14l-4-4 4-4M5 10h11a4 4 0 0 1 0 8h-1"/>'),
  open: line('<path d="M5 12h14M13 18l6-6M13 6l6 6"/>'),
  unfavorite: line(
    '<path d="M3 3l18 18M10.1 6.1 12 3l2.9 5.9 6.1.9-4.4 4.3M17.9 17.9l.3 3.1-6.2-3.3L5.8 21 7 14.2 2.5 9.8l5-.7"/>',
  ),
  // The large dots: a small circle each, not a point of the line.
  more: line(
    '<path d="M4 12a1 1 0 1 0 2 0a1 1 0 1 0-2 0M11 12a1 1 0 1 0 2 0a1 1 0 1 0-2 0M18 12a1 1 0 1 0 2 0a1 1 0 1 0-2 0"/>',
  ),
};

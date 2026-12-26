export { icons };

// A line icon as a CSS image, from the content of its SVG (24 by 24); drawn in the color of its place.
const line = (content: string) =>
  `url("data:image/svg+xml,${
    encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="black" stroke-width="1.75" `
        + `stroke-linecap="round" stroke-linejoin="round">${content}</svg>`,
    )
  }")`;

/** The app's icons: its own and its actions'. */
const icons = {
  // A globe.
  app: line(
    '<path d="M3 12a9 9 0 1 0 18 0a9 9 0 0 0-18 0M3.6 9h16.8M3.6 15h16.8M11.5 3a17 17 0 0 0 0 18M12.5 3a17 17 0 0 1 0 18"/>',
  ),
  add: line('<path d="M12 5v14M5 12h14"/>'),
  remove: line(
    '<path d="M4 7h16M10 11v6M14 11v6M5 7l1 12a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2l1-12M9 7V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v3"/>',
  ),
};

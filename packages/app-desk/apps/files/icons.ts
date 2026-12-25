export { icons };

const svg = (content: string, attributes: string) =>
  `url(${
    JSON.stringify(
      `data:image/svg+xml,${
        encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" ${attributes}>${content}</svg>`)
      }`,
    )
  })`;

// A line icon as a CSS image, from the content of its SVG (24 by 24).
const line = (content: string) =>
  svg(content, 'fill="none" stroke="black" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"');

// A filled one.
const filled = (content: string) => svg(content, 'fill="black"');

const folderPath = 'M5 4h4l3 3h7a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2';
const filePath = 'M14 3v4a1 1 0 0 0 1 1h4M17 21H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h7l5 5v11a2 2 0 0 1-2 2';
const starPath = 'M12 17.75l-6.17 3.25 1.18-6.87-5-4.87 6.9-1 3.09-6.26 3.09 6.26 6.9 1-5 4.87 1.18 6.87z';
const trashPath =
  'M4 7h16M10 11v6M14 11v6M5 7l1 12a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2l1-12M9 7V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v3';

/** The app's icons: its modules', its actions', and those of the kinds of files. */
const icons = {
  // The app's own: two folders, one behind the other.
  app: line(
    '<path d="M9 3h3l2 2h5a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2M17 16v2a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h2"/>',
  ),
  files: line(`<path d="${folderPath}"/>`),
  recent: line('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 3"/>'),
  favorites: line(`<path d="${starPath}"/>`),
  trash: line(`<path d="${trashPath}"/>`),

  storage: line(
    '<path d="M3 7a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v2a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3zM3 15a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v2a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3zM7 8v.01M7 16v.01M11 8h6M11 16h6"/>',
  ),
  collapseAll: line(
    '<rect x="7" y="7" width="14" height="14" rx="2.67"/><path d="M4.01 16.74A2 2 0 0 1 3 15V5c0-1.1.9-2 2-2h10c.75 0 1.16.39 1.5 1M11 14h6"/>',
  ),
  folder: filled(`<path d="${folderPath}"/>`),
  file: line(`<path d="${filePath}"/>`),
  image: line(`<path d="${filePath}"/><path d="M8 17l2.5-3 2 2 1.5-2 2 3M9.5 11.5h.01"/>`),
  document: line(`<path d="${filePath}"/><path d="M9 13h6M9 17h6M9 9h1"/>`),
  archive: line(`<path d="${filePath}"/><path d="M11 5h1M11 8h1M11 11h1M11 14h2v3h-2z"/>`),
  media: line(`<path d="${filePath}"/><path d="M10 12v5l4.5-2.5z"/>`),

  star: filled(`<path d="${starPath}"/>`),
  favorite: line(`<path d="${starPath}"/>`),
  unfavorite: line(`<path d="${starPath}"/><path d="M3 3l18 18"/>`),
  open: line('<path d="M5 12h14M13 18l6-6M13 6l6 6"/>'),
  up: line('<path d="M12 5v14M18 11l-6-6M6 11l6-6"/>'),
  upload: line('<path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2M7 9l5-5 5 5M12 4v12"/>'),
  download: line('<path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2M7 11l5 5 5-5M12 4v12"/>'),
  newFolder: line(`<path d="${folderPath}"/><path d="M12 10v6M9 13h6"/>`),
  rename: line('<path d="M4 20h4L18.5 9.5a2.83 2.83 0 0 0-4-4L4 16v4M13.5 6.5l4 4"/>'),
  move: line(`<path d="${folderPath}"/><path d="M9 13h6M13 11l2 2-2 2"/>`),
  show: line('<path d="M17 7L7 17M8 7h9v9"/>'),
  restore: line('<path d="M9 14l-4-4 4-4M5 10h11a4 4 0 0 1 0 8h-1"/>'),
  delete: line(`<path d="${trashPath}"/>`),
  // The large dots: a small circle each, not a point of the line.
  more: line(
    '<path d="M4 12a1 1 0 1 0 2 0a1 1 0 1 0-2 0M11 12a1 1 0 1 0 2 0a1 1 0 1 0-2 0M18 12a1 1 0 1 0 2 0a1 1 0 1 0-2 0"/>',
  ),
} as const;

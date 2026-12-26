import { constant } from '../shared/utils.js';

export { icons };

// An icon as a CSS image, drawn as a mask in its place's color. Tabler's (MIT), on a 24×24 grid.
const image = (paths: readonly string[], strokeWidth = 2) =>
  `url("data:image/svg+xml,${
    encodeURIComponent(
      `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='${strokeWidth}' stroke-linecap='round' stroke-linejoin='round'>${
        paths.map((path) => `<path d='${path}'/>`).join('')
      }</svg>`,
    )
  }")`;

const square = (x: number, y: number) =>
  `M${x} ${y}m0 1a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v4a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1z`;

const icons = constant({
  file: image(
    ['M14 3v4a1 1 0 0 0 1 1h4', 'M17 21h-10a2 2 0 0 1 -2 -2v-14a2 2 0 0 1 2 -2h7l5 5v11a2 2 0 0 1 -2 2'],
    1.5,
  ),
  folder: image(['M5 4h4l3 3h7a2 2 0 0 1 2 2v8a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2v-11a2 2 0 0 1 2 -2'], 1.5),
  check: image(['M5 12l5 5l10 -10'], 2.5),
  back: image(['M5 12l14 0', 'M5 12l6 6', 'M5 12l6 -6']),
  forward: image(['M5 12l14 0', 'M13 18l6 -6', 'M13 6l6 6']),
  up: image(['M12 5l0 14', 'M18 11l-6 -6', 'M6 11l6 -6']),
  newFolder: image([
    'M12 19h-7a2 2 0 0 1 -2 -2v-11a2 2 0 0 1 2 -2h4l3 3h7a2 2 0 0 1 2 2v3.5',
    'M16 19h6',
    'M19 16v6',
  ]),
  details: image(['M13 5h8', 'M13 9h5', 'M13 15h8', 'M13 19h5', square(3, 4), square(3, 14)]),
  list: image(['M9 6l11 0', 'M9 12l11 0', 'M9 18l11 0', 'M5 6l0 .01', 'M5 12l0 .01', 'M5 18l0 .01']),
  icons: image([square(4, 4), square(14, 4), square(4, 14), square(14, 14)]),
  sorted: image(['M6 15l6 -6l6 6'], 2.5),
});

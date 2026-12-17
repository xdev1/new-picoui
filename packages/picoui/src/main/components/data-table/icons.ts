import { constant } from '../shared/utils.js';

export type { TableIcon };
export { ICON_CSS, iconImage };

// The paths of the table's icons. Outlined: Tabler's (MIT), on a 24×24 grid; `fitWidth` and `deselect` are drawn in
// their style.
const OUTLINED_PATHS = constant({
  fitWidth: ['M4 5v14', 'M20 5v14', 'M8 12h8', 'M10 10l-2 2l2 2', 'M14 10l2 2l-2 2'],
  arrowBackUp: ['M9 14l-4 -4l4 -4', 'M5 10h11a4 4 0 1 1 0 8h-1'],
  chevronRight: ['M9 6l6 6l-6 6'],
  chevronLeft: ['M15 6l-6 6l6 6'],
  chevronDown: ['M6 9l6 6l6 -6'],
  search: ['M3 10a7 7 0 1 0 14 0a7 7 0 1 0 -14 0', 'M21 21l-6 -6'],
  close: ['M18 6l-12 12', 'M6 6l12 12'],
  check: ['M5 12l5 5l10 -10'],
  deselect: [
    'M4 7v-2a1 1 0 0 1 1 -1h2',
    'M11 4h2',
    'M17 4h2a1 1 0 0 1 1 1v2',
    'M20 11v2',
    'M20 17v2a1 1 0 0 1 -1 1h-2',
    'M13 20h-2',
    'M7 20h-2a1 1 0 0 1 -1 -1v-2',
    'M4 13v-2',
    'M3 3l18 18',
  ],
  refresh: ['M20 11a8.1 8.1 0 0 0 -15.5 -2m-.5 -4v4h4', 'M4 13a8.1 8.1 0 0 0 15.5 2m.5 4v-4h-4'],
  filterLines: ['M4 6h16', 'M6 12h12', 'M9 18h6'],
  eraser: [
    'M19 20h-10.5l-4.21 -4.3a1 1 0 0 1 0 -1.41l10 -10a1 1 0 0 1 1.41 0l5 5a1 1 0 0 1 0 1.41l-9.2 9.3',
    'M18 13.3l-6.3 -6.3',
  ],
  rotate: ['M19.95 11a8 8 0 1 0 -.5 4m.5 5v-5h-5'],
  users: [
    'M5 7a4 4 0 1 0 8 0a4 4 0 1 0 -8 0',
    'M3 21v-2a4 4 0 0 1 4 -4h4a4 4 0 0 1 4 4v2',
    'M16 3.13a4 4 0 0 1 0 7.75',
    'M21 21v-2a4 4 0 0 0 -3 -3.85',
  ],
  lock: [
    'M5 13a2 2 0 0 1 2 -2h10a2 2 0 0 1 2 2v6a2 2 0 0 1 -2 2h-10a2 2 0 0 1 -2 -2v-6z',
    'M11 16a1 1 0 1 0 2 0a1 1 0 0 0 -2 0',
    'M8 11v-4a4 4 0 1 1 8 0v4',
  ],
  save: [
    'M6 4h10l4 4v10a2 2 0 0 1 -2 2h-12a2 2 0 0 1 -2 -2v-12a2 2 0 0 1 2 -2',
    'M10 14a2 2 0 1 0 4 0a2 2 0 1 0 -4 0',
    'M14 4l0 4l-6 0l0 -4',
  ],
  trash: ['M4 7l16 0', 'M10 11l0 6', 'M14 11l0 6', 'M5 7l1 12a2 2 0 0 0 2 2h8a2 2 0 0 0 2 -2l1 -12', 'M9 7v-3h6v3'],
  grip: [
    'M9 5m-1 0a1 1 0 1 0 2 0a1 1 0 1 0 -2 0',
    'M9 12m-1 0a1 1 0 1 0 2 0a1 1 0 1 0 -2 0',
    'M9 19m-1 0a1 1 0 1 0 2 0a1 1 0 1 0 -2 0',
    'M15 5m-1 0a1 1 0 1 0 2 0a1 1 0 1 0 -2 0',
    'M15 12m-1 0a1 1 0 1 0 2 0a1 1 0 1 0 -2 0',
    'M15 19m-1 0a1 1 0 1 0 2 0a1 1 0 1 0 -2 0',
  ],
  dots: [
    'M12 12m-1 0a1 1 0 1 0 2 0a1 1 0 1 0 -2 0',
    'M12 19m-1 0a1 1 0 1 0 2 0a1 1 0 1 0 -2 0',
    'M12 5m-1 0a1 1 0 1 0 2 0a1 1 0 1 0 -2 0',
  ],
});

// Filled: Bootstrap's (MIT) sort arrows and columns and the Codicons' filter (CC BY 4.0), on a 16×16 grid; Tabler's
// filled caret on 24×24. `sortHeads`: the heads of the two sort arrows without their shafts (a sortable column that is
// not sorted).
const FILLED_PATHS = constant({
  caretRight: {
    grid: 24,
    paths: [
      'M9 6c0 -.852 .986 -1.297 1.623 -.783l.084 .076l6 6a1 1 0 0 1 .083 1.32l-.083 .094l-6 6l-.094 .083l-.077 .054l-.096 .054l-.036 .017l-.067 .027l-.108 .032l-.053 .01l-.06 .01l-.057 .004l-.059 .002l-.059 -.002l-.058 -.005l-.06 -.009l-.052 -.01l-.108 -.032l-.067 -.027l-.132 -.07l-.09 -.065l-.081 -.073l-.083 -.094l-.054 -.077l-.054 -.096l-.017 -.036l-.027 -.067l-.032 -.108l-.01 -.053l-.01 -.06l-.004 -.057l-.002 -12.059z',
    ],
  },
  sortHeads: {
    grid: 16,
    paths: [
      'M8 2.207l3.646 3.647a.5.5 0 0 0 .708-.708l-4-4a.5.5 0 0 0-.708 0l-4 4a.5.5 0 1 0 .708.708z',
      'M8 13.793l3.646-3.647a.5.5 0 0 1 .708.708l-4 4a.5.5 0 0 1-.708 0l-4-4a.5.5 0 0 1 .708-.708z',
    ],
  },
  arrowUp: {
    grid: 16,
    paths: [
      'M8 15a.5.5 0 0 0 .5-.5V2.707l3.146 3.147a.5.5 0 0 0 .708-.708l-4-4a.5.5 0 0 0-.708 0l-4 4a.5.5 0 1 0 .708.708L7.5 2.707V14.5a.5.5 0 0 0 .5.5',
    ],
  },
  arrowDown: {
    grid: 16,
    paths: [
      'M8 1a.5.5 0 0 1 .5.5v11.793l3.146-3.147a.5.5 0 0 1 .708.708l-4 4a.5.5 0 0 1-.708 0l-4-4a.5.5 0 0 1 .708-.708L7.5 13.293V1.5A.5.5 0 0 1 8 1',
    ],
  },
  filter: {
    grid: 16,
    paths: [
      'M9.5 14H6.5C6.224 14 6 13.776 6 13.5V9.329C6 8.928 5.844 8.552 5.561 8.268L1.561 4.268C1.205 3.911 1 3.418 1 2.914C1 1.858 1.858 1 2.914 1H13.086C14.142 1 15 1.858 15 2.914C15 3.417 14.796 3.911 14.439 4.267L10.439 8.267C10.156 8.551 10 8.927 10 9.328V13.499C10 13.775 9.776 13.999 9.5 13.999V14ZM7 13H9V9.329C9 8.661 9.26 8.033 9.732 7.561L13.732 3.561C13.902 3.391 14 3.155 14 2.915C14 2.411 13.59 2.001 13.086 2.001H2.914C2.41 2.001 2 2.411 2 2.915C2 3.155 2.098 3.391 2.268 3.562L6.268 7.562C6.741 8.034 7 8.662 7 9.33V13.001V13Z',
    ],
  },
  columns: {
    grid: 16,
    paths: [
      'M0 1.5A1.5 1.5 0 0 1 1.5 0h13A1.5 1.5 0 0 1 16 1.5v13a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 0 14.5zM1.5 1a.5.5 0 0 0-.5.5v13a.5.5 0 0 0 .5.5H5V1zM10 15V1H6v14zm1 0h3.5a.5.5 0 0 0 .5-.5v-13a.5.5 0 0 0-.5-.5H11z',
    ],
  },
});

type OutlinedIcon = keyof typeof OUTLINED_PATHS;

type FilledIcon = keyof typeof FILLED_PATHS;

// An icon of the table, by its name (`data-icon` of a `data-table__icon`).
type TableIcon = OutlinedIcon | FilledIcon;

const TABLE_ICONS = constant([
  ...(Object.keys(OUTLINED_PATHS) as OutlinedIcon[]),
  ...(Object.keys(FILLED_PATHS) as FilledIcon[]),
]);

// An icon as a CSS image (`url(…)` of its SVG): what a mask draws it from, in the stylesheet and in a menu's items.
function iconImage(name: TableIcon): string {
  return `url("data:image/svg+xml,${encodeURIComponent(svgOf(name))}")`;
}

function svgOf(name: TableIcon): string {
  if (name in FILLED_PATHS) {
    const { grid, paths } = FILLED_PATHS[name as FilledIcon];
    const shapes = paths.map((path) => `<path d="${path}"/>`).join('');

    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${grid} ${grid}">${shapes}</svg>`;
  }

  const lines = OUTLINED_PATHS[name as OutlinedIcon].map((path) => `<path d="${path}"/>`).join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="black" stroke-width="2" `
    + `stroke-linecap="round" stroke-linejoin="round">${lines}</svg>`;
}

// A built-in icon is an empty element in the text's color, cut out by its image, which `data-icon` names. An action's own
// draws itself (`components/shared/app-content.ts`).
const ICON_CSS = /* css */ `
  .data-table__icon {
    display: inline-block;
    flex: none;
    width: 1.15em;
    height: 1.15em;
    vertical-align: middle;
  }

  .data-table__icon[data-icon] {
    background-color: currentColor;
    mask: center / contain no-repeat;
  }

  ${
  TABLE_ICONS.map((name) => `.data-table__icon[data-icon='${name}'] { mask-image: ${iconImage(name)}; }`).join('\n  ')
}
`;

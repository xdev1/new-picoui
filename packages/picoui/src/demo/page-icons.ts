import { constant } from '../main/components/shared/utils.js';
import { icon, icons } from './icons.js';

export { GROUP_ICONS, PAGE_ICONS };

const FRAME = `<rect x='4' y='4' width='16' height='16' rx='2'/>`;

const CALENDAR = `<rect x='4' y='5' width='16' height='16' rx='2'/><path d='M16 3v4M8 3v4M4 11h16'/>`;

// The icons of the demo's pages, by their ids: in the cockpit's menus and on the start page's cards. The demo's own
// line icons (plain shapes, drawn like Tabler's), two of them shared with the examples (`icons.ts`).
const PAGE_ICONS = constant({
  'inputs': icon(`<rect x='3' y='7' width='18' height='10' rx='2'/><path d='M7 10.5v3'/>`),
  'choices': icon(`<rect x='3' y='7' width='18' height='10' rx='2'/><path d='M13 11l2 2l2-2'/>`),
  'date-field': icon(CALENDAR),
  'checkbox': icon(`${FRAME}<path d='M9 12l2 2l4-4'/>`),
  'switch': icon(`<rect x='2' y='7' width='20' height='10' rx='5'/><circle cx='16' cy='12' r='2'/>`),
  'checkbox-group': icon(
    `<path d='M3.5 5.5l1.5 1.5l2.5-2.5M3.5 11.5l1.5 1.5l2.5-2.5M3.5 17.5l1.5 1.5l2.5-2.5M11 6h9M11 12h9M11 18h9'/>`,
  ),
  'radio-group': icon(`<circle cx='12' cy='12' r='9'/><circle cx='12' cy='12' r='3'/>`),
  'buttons': icon(`<rect x='3' y='7' width='18' height='10' rx='5'/><path d='M9 12h6'/>`),
  'tabs': icon(
    `<path d='M3 9h18v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM3 9V7a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M11 7h4a2 2 0 0 1 2 2'/>`,
  ),
  'form-layout': icon(
    `<path d='M3 8h4M3 16h4'/><rect x='10' y='5' width='11' height='6' rx='1.5'/><rect x='10' y='13' width='11' height='6' rx='1.5'/>`,
  ),
  'data-table': icon(`<rect x='3' y='4' width='18' height='16' rx='2'/><path d='M3 10h18M10 4v16'/>`),
  'date-picker': icon(`${CALENDAR}<path d='M8 15h2v2H8z'/>`),
  'file-upload': icon(`<path d='M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2M7 9l5-5l5 5M12 4v12'/>`),
  'upload-manager': icons.folder,
  'tree-view': icon(`<path d='M9 6h11M12 12h8M15 18h5M5 6v.01M8 12v.01M11 18v.01'/>`),
  'badge': icon(`<rect x='3' y='8' width='18' height='8' rx='4'/><path d='M8 12h8'/>`),
  'status-view': icon(`<circle cx='12' cy='12' r='9'/><path d='M12 8v4M12 16h.01'/>`),
  'login': icon(
    `<rect x='5' y='11' width='14' height='10' rx='2'/><path d='M8 11V7a4 4 0 0 1 8 0v4'/><circle cx='12' cy='16' r='1'/>`,
  ),
  'nav-tree': icon(`${FRAME}<path d='M9 4v16'/>`),
  'top-bar': icon(`${FRAME}<path d='M4 9h16'/>`),
  'cockpit': icon(`${FRAME}<path d='M4 9h16M9 9v11'/>`),
  'app-frame': icon(`${FRAME}<path d='M4 9h16M7 13h5'/>`),
  'page-header': icon(`<path d='M4 7h10M4 12h6M17 6v6M14 9h6M4 18h16'/>`),
  'dialogs': icon(`<rect x='3' y='5' width='18' height='14' rx='2'/><path d='M3 9h18M13 15h4'/>`),
  'toasts': icons.bell,
  'menus': icon(`<path d='M4 6h16M4 12h16M4 18h16'/>`),
  'vue': icon(`<path d='M2 4h4l6 10.5L18 4h4L12 21zM8 4l4 7l4-7'/>`),
  'angular': icon(`<path d='M12 3l8.5 3l-1.5 11l-7 4l-7-4L3.5 6zM8.5 15.5L12 7l3.5 8.5M9.8 12.5h4.4'/>`),
  'board-manager': icon(`<path d='M3 4h18M4 4v10a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V4M12 16v4M9 20h6M8 12l3-3l2 2l3-3'/>`),
  'file-center': icon(
    `<path d='M9 3h3l2 2h5a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2M17 16v2a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h2'/>`,
  ),
});

// The icons of the pages' groups, by their names: on the top bar's entries. Tabler's `forms`, `database`,
// `app-window`, `stack-2`, `book` and `apps` (MIT), simplified.
const GROUP_ICONS = constant({
  'Fields': icon(`<rect x='3' y='4' width='18' height='6' rx='2'/><rect x='3' y='14' width='18' height='6' rx='2'/>`),
  'Data': icon(
    `<ellipse cx='12' cy='6' rx='8' ry='3'/><path d='M4 6v6a8 3 0 0 0 16 0V6M4 12v6a8 3 0 0 0 16 0v-6'/>`,
  ),
  'App frame': icon(`<rect x='3' y='5' width='18' height='14' rx='2'/><path d='M3 9h18M6 7h.01M9 7h.01'/>`),
  'Overlays': icon(`<path d='M12 4l-8 4l8 4l8-4zM4 12l8 4l8-4M4 16l8 4l8-4'/>`),
  'Guides': icon(
    `<path d='M3 19a9 9 0 0 1 9 0a9 9 0 0 1 9 0M3 6a9 9 0 0 1 9 0a9 9 0 0 1 9 0M3 6v13M12 6v13M21 6v13'/>`,
  ),
  'Apps': icon(
    `<rect x='4' y='4' width='6' height='6' rx='1'/><rect x='14' y='4' width='6' height='6' rx='1'/><rect x='4' y='14' width='6' height='6' rx='1'/><rect x='14' y='14' width='6' height='6' rx='1'/>`,
  ),
});

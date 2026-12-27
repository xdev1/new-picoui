import { icon, icons } from './icons.js';

export { folderIcons, groupIcons, pageIcons };

const frame = `<rect x='4' y='4' width='16' height='16' rx='2'/>`;

const calendar = `<rect x='4' y='5' width='16' height='16' rx='2'/><path d='M16 3v4M8 3v4M4 11h16'/>`;

// The icons of the explorer's pages, by their ids: in the cockpit's menus and on the start page's cards. The explorer's own
// line icons (plain shapes, drawn like Tabler's), two of them shared with the examples (`icons.ts`).
const pageIcons = {
  'inputs': icon(`<rect x='3' y='7' width='18' height='10' rx='2'/><path d='M7 10.5v3'/>`),
  'choices': icon(`<rect x='3' y='7' width='18' height='10' rx='2'/><path d='M13 11l2 2l2-2'/>`),
  'date-field': icon(calendar),
  'checkbox': icon(`${frame}<path d='M9 12l2 2l4-4'/>`),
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
  'date-picker': icon(`${calendar}<path d='M8 15h2v2H8z'/>`),
  'event-calendar': icon(`${calendar}<path d='M7.5 14.5h5M11 17.5h5.5'/>`),
  'file-upload': icon(`<path d='M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2M7 9l5-5l5 5M12 4v12'/>`),
  'file-picker': icon(
    `<path d='M5 4h4l3 3h7a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2M9 13l2 2l4-4'/>`,
  ),
  'tree-view': icon(`<path d='M9 6h11M12 12h8M15 18h5M5 6v.01M8 12v.01M11 18v.01'/>`),
  'list-detail': icon(
    `<rect x='3' y='4' width='18' height='16' rx='2'/><path d='M10 4v16M6 8h1M6 12h1M6 16h1M14 9h4'/>`,
  ),
  'layout': icon(
    `<rect x='3' y='4' width='7' height='16' rx='1.5'/><rect x='13' y='4' width='8' height='7' rx='1.5'/><rect x='13' y='13' width='8' height='7' rx='1.5'/>`,
  ),
  'split-panel': icon(`<rect x='3' y='5' width='18' height='14' rx='2'/><path d='M10 5v14M13.5 10.5L15 12l-1.5 1.5'/>`),
  'card': icon(`<rect x='3' y='5' width='18' height='14' rx='2'/><path d='M7 9h6M7 13h10'/>`),
  'card-button': icon(
    `<rect x='3' y='6' width='18' height='12' rx='2'/><rect x='6' y='9' width='4' height='4' rx='1'/><path d='M13 10h5M13 14h3'/>`,
  ),
  'typography': icon(`<path d='M4 7V4h16v3M9 20h6M12 4v16'/>`),
  'timeline': icon(
    `<path d='M6 4v16M11 7h9M11 12h9M11 17h6'/><circle cx='6' cy='7' r='1.5'/><circle cx='6' cy='17' r='1.5'/>`,
  ),
  'description-list': icon(`<path d='M4 7h4M4 12h4M4 17h4M12 7h8M12 12h8M12 17h5'/>`),
  'alert': icon(`<path d='M3 12a9 9 0 1 0 18 0a9 9 0 0 0-18 0M12 8v4M12 16h.01'/>`),
  'badge': icon(`<rect x='3' y='8' width='18' height='8' rx='4'/><path d='M8 12h8'/>`),
  // Tabler's `user-circle` (MIT).
  'avatar': icon(
    `<circle cx='12' cy='12' r='9'/><circle cx='12' cy='10' r='3'/><path d='M6.2 18.8a4 4 0 0 1 3.8-2.8h4a4 4 0 0 1 3.8 2.8'/>`,
  ),
  'pagination': icon(`<path d='M8 8l-4 4 4 4M16 8l4 4-4 4'/><circle cx='12' cy='12' r='1'/>`),
  'sparkline': icon(`<path d='M3 16l4-5 4 3 4-7 3 4 3-2'/>`),
  'meter': icon(`<rect x='3' y='9' width='18' height='6' rx='3'/><path d='M7 12h6'/>`),
  'status-view': icon(`<circle cx='12' cy='12' r='9'/><path d='M12 8v4M12 16h.01'/>`),
  'login': icon(
    `<rect x='5' y='11' width='14' height='10' rx='2'/><path d='M8 11V7a4 4 0 0 1 8 0v4'/><circle cx='12' cy='16' r='1'/>`,
  ),
  'nav-tree': icon(`${frame}<path d='M9 4v16'/>`),
  'top-bar': icon(`${frame}<path d='M4 9h16'/>`),
  'cockpit': icon(`${frame}<path d='M4 9h16M9 9v11'/>`),
  'app-frame': icon(`${frame}<path d='M4 9h16M7 13h5'/>`),
  'page-header': icon(`<path d='M4 7h10M4 12h6M17 6v6M14 9h6M4 18h16'/>`),
  'dialogs': icon(`<rect x='3' y='5' width='18' height='14' rx='2'/><path d='M3 9h18M13 15h4'/>`),
  'toasts': icons.bell,
  // A button with its menu open below it (not three lines: they read as a button to press).
  'menus': icon(
    `<rect x='3' y='3' width='11' height='5' rx='1.5'/><rect x='3' y='11' width='18' height='10' rx='2'/><path d='M7 14.5h10M7 17.5h6'/>`,
  ),
  'quick-search': icon(`<path d='M3 10a7 7 0 1 0 14 0a7 7 0 1 0-14 0M21 21l-6-6'/>`),
  'breadcrumb': icon(`<path d='M3 12h4M10 8l4 4-4 4M17 12h4'/>`),
  // Tabler's `link` (MIT).
  'link': icon(
    `<path d='M9 15l6-6M11 6l.5-.5a5 5 0 0 1 7 7l-.5.5M13 18l-.4.5a5 5 0 0 1-7-7l.4-.5'/>`,
  ),
  'popover': icon(
    `<path d='M5 4h14a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1h-9l-3 3v-3H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zM8 8h8M8 12h5'/>`,
  ),
  'tooltip': icon(`<path d='M5 5h14a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1h-5l-2 3-2-3H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z'/>`),
} as const;

// The icons of the pages' groups, by their names: on the top bar's entries. Tabler's `stack-2` and `apps` (MIT),
// simplified.
const groupIcons = {
  'Components': icon(`<path d='M12 4l-8 4l8 4l8-4zM4 12l8 4l8-4M4 16l8 4l8-4'/>`),
  'Demo apps': icon(
    `<rect x='4' y='4' width='6' height='6' rx='1'/><rect x='14' y='4' width='6' height='6' rx='1'/><rect x='4' y='14' width='6' height='6' rx='1'/><rect x='14' y='14' width='6' height='6' rx='1'/>`,
  ),
} as const;

// The icons of the folders of the group "Components", by their names: in its menu. Tabler's `forms`, `database` and
// `app-window` (MIT), simplified; the others are a page's.
const folderIcons = {
  'Forms': icon(`<rect x='3' y='4' width='18' height='6' rx='2'/><rect x='3' y='14' width='18' height='6' rx='2'/>`),
  'Actions': pageIcons['buttons'],
  'Data': icon(
    `<ellipse cx='12' cy='6' rx='8' ry='3'/><path d='M4 6v6a8 3 0 0 0 16 0V6M4 12v6a8 3 0 0 0 16 0v-6'/>`,
  ),
  'Navigation': pageIcons['nav-tree'],
  'Feedback': pageIcons['tooltip'],
  'App': icon(`<rect x='3' y='5' width='18' height='14' rx='2'/><path d='M3 9h18M6 7h.01M9 7h.01'/>`),
  'Layout': pageIcons['layout'],
} as const;

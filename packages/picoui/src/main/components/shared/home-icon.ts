import { svgUrl } from '../nav-tree/styles.js';

export { homeIcon };

// The icon of an entry that leads home (the cockpit's start page, the app frame's first crumb): Tabler's `home`
// (MIT), as a CSS image.
const homeIcon = svgUrl(
  `<path d='M5 12H3l9-9 9 9h-2M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7M9 21v-6a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v6'/>`,
  '1.75',
);

export { demoLinks };

// App Desk's entry in picoui's explorer: it looks for a file of this name in every folder beside its own. A site of its
// own, which the explorer opens in a new tab. The shape: `DemoLink` of `packages/picoui/src/explorer/demo-apps.ts`.

// Its demo where the explorer was built as a part of a site that has it too (`VITE_APP_DESK_URL`: its address there, set
// by the site's build); with the development server its own one (the root's `npm run dev` starts it); else none.
const url = import.meta.env.VITE_APP_DESK_URL
  ?? (import.meta.env.MODE === 'development' ? 'http://localhost:5180/' : undefined);

const demoLinks = url === undefined || url === '' ? [] : [
  {
    id: 'app-desk',
    title: 'App Desk',
    description: 'A shell for apps installed at run time: workspaces, a dashboard, chat, files, notes',
    // Tabler's `layout-dashboard` (MIT).
    icon: `url("data:image/svg+xml,${
      encodeURIComponent(
        `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2' `
          + `stroke-linecap='round' stroke-linejoin='round'><path d='M5 4h4a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1H5a1 1 0 0 `
          + `1-1-1V5a1 1 0 0 1 1-1M5 16h4a1 1 0 0 1 1 1v2a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-2a1 1 0 0 1 1-1M15 12h4a1 1 `
          + `0 0 1 1 1v6a1 1 0 0 1-1 1h-4a1 1 0 0 1-1-1v-6a1 1 0 0 1 1-1M15 4h4a1 1 0 0 1 1 1v2a1 1 0 0 1-1 1h-4a1 1 `
          + `0 0 1-1-1V5a1 1 0 0 1 1-1'/></svg>`,
      )
    }")`,
    href: url,
  },
];

export { demoApps };

// This package's demo app, for picoui's explorer: it looks for a file of this name in every folder beside its own, and
// shows each app as a page. The shape: `DemoApp` of `packages/picoui/src/explorer/demo-apps.ts`.
const demoApps = [
  {
    id: 'crud-demo',
    standalone: true,
    title: 'CRUD demo (app frame)',
    description: 'Customers and orders in an app frame, without a cockpit',
    // Tabler's `table` (MIT).
    icon: `url("data:image/svg+xml,${
      encodeURIComponent(
        `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2' `
          + `stroke-linecap='round' stroke-linejoin='round'><path d='M3 5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v14a2 2 0 0 1`
          + `-2 2H5a2 2 0 0 1-2-2zM3 10h18M10 3v18'/></svg>`,
      )
    }")`,
    load: () => import('./src/demo/crud-demo.js').then((module) => module.CrudDemo),
  },
];

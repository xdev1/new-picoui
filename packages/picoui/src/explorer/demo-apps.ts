import { icon } from './icons.js';

export type { DemoApp, DemoLink };
export { demoApps, demoLinks };

/** A whole app the explorer shows as a page, from a package beside this one. */
type DemoApp = {
  /** The first segment of the page's hash; what follows is the app's own (`#board-manager/boards/b1`). */
  readonly id: string;
  readonly title: string;
  /** One line, on the app's card of the start page. */
  readonly description: string;
  /** A CSS image. */
  readonly icon: string;
  /** The app as a custom element, as high as its container; loaded when its page is opened. Not registered. */
  readonly load: () => Promise<CustomElementConstructor>;
};

/** A whole app that is a site of its own beside the explorer's: its entry leaves the explorer for it. */
type DemoLink = {
  readonly id: string;
  readonly title: string;
  /** One line, on the app's card of the start page. */
  readonly description: string;
  /** A CSS image. */
  readonly icon: string;
  /** The app's address. */
  readonly href: string;
};

// Every package beside this one may have a file `demo-apps.ts` that exports its apps as `demoApps`. Vite finds the files
// (`import.meta.glob`); without any there are none, and the explorer is the same without its apps.
const demoApps: readonly DemoApp[] = Object.values(
  import.meta.glob<readonly DemoApp[]>('../../../*/demo-apps.ts', { eager: true, import: 'demoApps' }),
).flat();

// App Desk's demo, where the explorer was built as a part of a site that has it too (`VITE_APP_DESK_URL`: its
// address there, set by the site's build); else none.
const appDeskUrl: unknown = import.meta.env.VITE_APP_DESK_URL;

const demoLinks: readonly DemoLink[] = typeof appDeskUrl === 'string' && appDeskUrl !== ''
  ? [
    {
      id: 'app-desk',
      title: 'App Desk',
      description: 'A shell for apps installed at run time: workspaces, a dashboard, chat, files, notes',
      // Tabler's `layout-dashboard` (MIT).
      icon: icon(
        `<path d='M5 4h4a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1M5 16h4a1 1 0 0 1 1 1v2a1 1 0 0 `
          + `1-1 1H5a1 1 0 0 1-1-1v-2a1 1 0 0 1 1-1M15 12h4a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1h-4a1 1 0 0 1-1-1v-6a1 1 0 0 `
          + `1 1-1M15 4h4a1 1 0 0 1 1 1v2a1 1 0 0 1-1 1h-4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1'/>`,
      ),
      href: appDeskUrl,
    },
  ]
  : [];

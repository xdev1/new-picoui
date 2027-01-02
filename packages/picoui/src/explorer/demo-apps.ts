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
  /** Its entry opens it alone, without the explorer's frame, in a new tab. */
  readonly standalone?: boolean;
};

/** A whole app that is a site of its own beside the explorer's: its entry opens it in a new tab. */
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

// Every package beside this one may have a file `demo-apps.ts` that exports its apps as `demoApps` and its sites as
// `demoLinks`. Vite finds the files (`import.meta.glob`); without any there are none, and the explorer is the same
// without them.
const packages = Object.values(
  import.meta.glob<{ demoApps?: readonly DemoApp[]; demoLinks?: readonly DemoLink[] }>('../../../*/demo-apps.ts', {
    eager: true,
  }),
);

const demoApps: readonly DemoApp[] = packages.flatMap((module) => module.demoApps ?? []);
const demoLinks: readonly DemoLink[] = packages.flatMap((module) => module.demoLinks ?? []);

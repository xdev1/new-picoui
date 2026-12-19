export type { DemoApp };
export { demoApps };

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

// Every package beside this one may have a file `demo-apps.ts` that exports its apps as `demoApps`. Vite finds the files
// (`import.meta.glob`); without any there are none, and the explorer is the same without its apps.
const demoApps: readonly DemoApp[] = Object.values(
  import.meta.glob<readonly DemoApp[]>('../../../*/demo-apps.ts', { eager: true, import: 'demoApps' }),
).flat();

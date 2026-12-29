export type { HashRouter, HashRouterOptions, LeaveGuard, RouterState };
export { createHashRouter };

/** Where the app is; a new object with each change. */
type RouterState = {
  /** The path (`/meetings/m1`), without the hash's prefix. */
  readonly path: string;
  /** Whether the app has a page to go back or forward to. */
  readonly canBack: boolean;
  readonly canForward: boolean;
};

/** Something on the page that leaving it would lose: unsaved changes. */
type LeaveGuard = {
  /** Whether there is something to lose now. */
  isNeeded(): boolean;
  /** Asks the user; `true`: it may go. */
  ask(): Promise<boolean>;
  /** Gives it up, once every guard's question was answered with yes. */
  discard(): void;
};

type HashRouter = {
  /** The state; the same object until it changes. */
  state(): RouterState;
  subscribe(listener: () => void): () => void;
  /**
   * Opens a path: a new entry of the browser's history, or in place of the current one. `unasked`: without the guards'
   * questions, as what they guard is gone (a deleted record).
   */
  navigate(path: string, options?: { readonly replace?: boolean; readonly unasked?: boolean }): void;
  /**
   * Asks before the app leaves its path, by itself or by the browser, and before the browser closes or reloads the page
   * (its own question). Returns the function that ends it.
   */
  guard(guard: LeaveGuard): () => void;
  back(): void;
  forward(): void;
  /** The address of a path, for a link: the hash. */
  hrefOf(path: string): string;
  /** Ends it: the browser's history is no longer followed. */
  destroy(): void;
};

type HashRouterOptions = {
  /** The start of the routes in the hash (`board-manager`: `#board-manager/meetings`); without it `#/meetings`. */
  readonly prefix?: string | undefined;
  /** The app's element in the page: the hash is written only while it is shown (not inside `[hidden]`). */
  readonly element?: HTMLElement | undefined;
  /** What `/` opens instead, for an app without a start page. */
  readonly start?: string | undefined;
};

/**
 * What an entry of the browser's history knows of the app's own: its index there, and its run, the entries the browser
 * has one after another without any of another app between them, with the index the run starts at.
 */
type Mark = { readonly index: number; readonly run: string; readonly first: number };

/** An entry of the app's history; without a run, the browser has no entry of it. */
type Entry = { readonly path: string; readonly run: string | undefined };

let runCount = 0;

/**
 * The app's place in the page's hash, in step with the browser's history, which it may share with other apps of the
 * page:
 * - The app has a history of its own, whose Back and Forward skip the other apps' entries. Where the browser has the
 *   entry next to the current one, it moves (`history.go`); else the current one is replaced.
 * - The browser's Back and Forward, a link to a hash and a typed one move the app. A hash with another start is not
 *   the app's.
 * - Hidden, the app moves without the browser; shown again (a cockpit's page, a tab panel), it writes its path.
 * - A path is left only once nothing on it would be lost (`guard()`). The browser has moved already when it tells: it
 *   is brought back when the user stays. While they are asked, nothing else moves the app.
 * - After a reload the marks in the browser's entries still say where the app's history goes back to.
 */
function createHashRouter({ prefix, element, start = '/' }: HashRouterOptions = {}): HashRouter {
  const root = `#${prefix ?? ''}`;
  const listeners = new Set<() => void>();
  const entries: (Entry | undefined)[] = [];
  // The runs of this app's life (also the one a reload found), with their first index: other marks are too old.
  const runs = new Map<string, number>();

  const isHidden = () => element?.closest('[hidden]') != null;

  const hashOf = (path: string) => (prefix !== undefined && path === '/' ? root : `${root}${path}`);

  const resolved = (path: string) => (path === '/' ? start : path);

  // The path in the page's hash, `undefined` when it is not the app's.
  const pathInHash = () => {
    const { hash } = location;

    if (hash === root || (hash === '' && prefix === undefined)) {
      return '/';
    }

    return hash.startsWith(`${root}/`) ? hash.slice(root.length) : undefined;
  };

  const markInHistory = () => (history.state as Readonly<Record<string, Mark | undefined>> | null)?.[root];

  const newRun = (first: number) => {
    const id = `${Date.now()}-${++runCount}`;

    runs.set(id, first);

    return id;
  };

  const found = pathInHash() === undefined ? undefined : markInHistory();
  let index = found?.index ?? 0;
  let run = found?.run ?? newRun(0);

  if (found !== undefined) {
    runs.set(found.run, found.first);
  }

  entries[index] = { path: resolved(pathInHash() ?? '/'), run };

  const pathNow = () => entries[index]?.path ?? start;

  const stateNow = (): RouterState => ({
    path: pathNow(),
    // An entry before it that only the browser knows: from before a reload.
    canBack: entries[index - 1] !== undefined || index > (runs.get(run) ?? index),
    canForward: entries[index + 1] !== undefined,
  });

  let state = stateNow();

  const changed = () => {
    state = stateNow();
    listeners.forEach((listener) => listener());
  };

  const write = (push: boolean) => {
    const url = `${location.pathname}${location.search}${hashOf(pathNow())}`;
    const marks = { [root]: { index, run, first: runs.get(run) ?? index } satisfies Mark };

    if (push) {
      history.pushState(marks, '', url);
    } else {
      history.replaceState(marks, '', url);
    }
  };

  const guards = new Set<LeaveGuard>();
  let asking = false;
  // The browser went to another entry of the app, which the app has not followed yet.
  let isAhead = false;
  let ended = false;

  const neededGuards = () => [...guards].filter((guard) => guard.isNeeded());

  const mayLeave = async () => {
    for (const guard of neededGuards()) {
      if (!(await guard.ask())) {
        return false;
      }
    }

    return true;
  };

  // `move` runs at once where nothing would be lost.
  const leave = async (move: () => void) => {
    if (asking) {
      return;
    }

    if (neededGuards().length === 0) {
      move();

      return;
    }

    asking = true;

    const yes = await mayLeave().finally(() => {
      asking = false;
    });

    if (ended) {
      return;
    }

    const ahead = isAhead;

    isAhead = false;

    if (yes) {
      neededGuards().forEach((guard) => guard.discard());
      (ahead ? follow : move)();
    } else if (ahead) {
      bringBack();
    }
  };

  // The browser to the app's current entry.
  const bringBack = () => {
    if (pathInHash() === undefined) {
      return;
    }

    const mark = markInHistory();

    if (mark === undefined) {
      // A link or a typed hash: the entry after the current one.
      history.go(-1);
    } else if (mark.run === run && mark.index !== index) {
      history.go(index - mark.index);
    } else {
      // Nobody knows where the current one is: this one becomes it.
      run = newRun(index);
      entries[index] = { path: pathNow(), run };
      write(false);
      changed();
    }
  };

  const add = (path: string, entryRun: string | undefined) => {
    index += 1;
    entries.length = index;
    entries[index] = { path, run: entryRun };
  };

  const goTo = (next: string, replace: boolean) => {
    const hidden = isHidden();

    if (replace) {
      entries[index] = { path: next, run: hidden ? undefined : run };
    } else {
      add(next, hidden ? undefined : run);
    }

    if (!hidden) {
      write(!replace);
    }

    changed();
  };

  const navigate = (path: string, { replace = false, unasked = false } = {}) => {
    const next = resolved(path);

    if (unasked) {
      neededGuards().forEach((guard) => guard.discard());
    }

    if (next !== pathNow()) {
      void leave(() => goTo(next, replace));
    }
  };

  const step = (by: -1 | 1) => {
    const to = index + by;
    const target = entries[to];
    const mark = markInHistory();
    const hidden = isHidden();
    const isNext = target === undefined ? by < 0 && to >= (runs.get(run) ?? index) : target.run === run;

    if (isNext && !hidden && mark?.run === run && mark.index === index) {
      // The rest is `onPopState`'s.
      history.go(by);

      return;
    }

    if (target === undefined) {
      return;
    }

    // The current entry of the browser becomes the target's, so there is none of the page left.
    entries[index] = { path: pathNow(), run: undefined };
    index = to;
    run = newRun(to);
    entries[to] = { path: target.path, run };

    if (!hidden) {
      write(false);
    }

    changed();
  };

  const onPopState = () => {
    const inHash = pathInHash();

    if (inHash === undefined) {
      return;
    }

    isAhead = resolved(inHash) !== pathNow();

    if (isAhead) {
      void leave(() => {
        isAhead = false;
        follow();
      });
    } else {
      follow();
    }
  };

  const follow = () => {
    const inHash = pathInHash();

    if (inHash === undefined) {
      return;
    }

    const path = resolved(inHash);
    const mark = markInHistory();
    const known = mark === undefined ? undefined : entries[mark.index];

    if (mark !== undefined && runs.has(mark.run) && (known === undefined || known.path === path)) {
      ({ index, run } = mark);
      entries[index] = { path, run };
    } else if (path !== pathNow()) {
      // A typed hash or a link is a new entry after the current one; one with an old mark is anywhere.
      if (mark !== undefined) {
        run = newRun(index + 1);
      }

      add(path, run);
      write(false);
    } else if (path !== inHash) {
      write(false);
    }

    changed();
  };

  const onBeforeUnload = (event: BeforeUnloadEvent) => {
    if (neededGuards().length > 0) {
      event.preventDefault();
    }
  };

  // The app's place in the page is shown when it is chosen: the page has just written its bare prefix then.
  let hidden = isHidden();
  const observer = new MutationObserver(() => {
    const shown = hidden && !isHidden();
    const mark = markInHistory();

    hidden = isHidden();

    if (shown && !(mark?.index === index && runs.has(mark.run))) {
      run = newRun(index);
      entries[index] = { path: pathNow(), run };
      write(false);
      changed();
    }
  });
  const place = element?.closest('[data-hash-segment]');

  if (place != null) {
    observer.observe(place, { attributes: true, attributeFilter: ['hidden'] });
  }

  // Shown at once: the current entry is the app's, also without a hash (a page that opens with this app).
  if (!hidden) {
    write(false);
  }

  window.addEventListener('popstate', onPopState);
  window.addEventListener('beforeunload', onBeforeUnload);

  return {
    state: () => state,
    subscribe: (listener) => {
      listeners.add(listener);

      return () => void listeners.delete(listener);
    },
    navigate,
    guard: (guard) => {
      guards.add(guard);

      return () => void guards.delete(guard);
    },
    back: () => void leave(() => step(-1)),
    forward: () => void leave(() => step(1)),
    hrefOf: hashOf,
    destroy: () => {
      ended = true;
      observer.disconnect();
      window.removeEventListener('popstate', onPopState);
      window.removeEventListener('beforeunload', onBeforeUnload);
    },
  };
}

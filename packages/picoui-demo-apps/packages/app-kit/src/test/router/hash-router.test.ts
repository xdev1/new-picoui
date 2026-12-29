import { afterEach, beforeEach, describe, expect, test } from 'vitest';

import type { HashRouter, HashRouterOptions } from '../../main/router/hash-router.js';
import { createHashRouter } from '../../main/router/hash-router.js';

let routers: HashRouter[] = [];

const routerOf = (options?: HashRouterOptions) => {
  const router = createHashRouter(options);

  routers.push(router);

  return router;
};

// The browser's steps are asynchronous.
const popped = (act: () => void) =>
  new Promise<void>((resolve) => {
    addEventListener('popstate', () => resolve(), { once: true });
    act();
  });

const tick = () => new Promise((resolve) => setTimeout(resolve));

beforeEach(() => history.pushState(null, '', '/'));

afterEach(() => {
  routers.forEach((router) => router.destroy());
  routers = [];
  document.body.replaceChildren();
});

describe('the whole hash', () => {
  test('starts at the hash, and opens a path as a new entry', () => {
    history.replaceState(null, '', '#/a');

    const router = routerOf();
    const { length } = history;

    expect(router.state()).toEqual({ path: '/a', canBack: false, canForward: false });

    router.navigate('/b');

    expect(location.hash).toBe('#/b');
    expect(history.length).toBe(length + 1);
    expect(router.state()).toEqual({ path: '/b', canBack: true, canForward: false });
  });

  test('replaces, and does nothing for the path it is at', () => {
    const router = routerOf();
    const { length } = history;

    router.navigate('/b', { replace: true });
    router.navigate('/b');

    expect(location.hash).toBe('#/b');
    expect(history.length).toBe(length);
    expect(router.state().canBack).toBe(false);
  });

  test('goes back and forward with the browser', async () => {
    const router = routerOf();

    router.navigate('/a');
    router.navigate('/b');
    await popped(router.back);

    expect(location.hash).toBe('#/a');
    expect(router.state()).toEqual({ path: '/a', canBack: true, canForward: true });

    await popped(() => history.back());

    expect(router.state()).toEqual({ path: '/', canBack: false, canForward: true });

    await popped(router.forward);

    expect(router.state().path).toBe('/a');

    router.navigate('/c');

    expect(router.state().canForward).toBe(false);
  });

  test('follows a typed hash, as a new entry', async () => {
    const router = routerOf();

    await popped(() => {
      location.hash = '#/typed';
    });

    expect(router.state()).toEqual({ path: '/typed', canBack: true, canForward: false });

    await popped(router.back);

    expect(router.state().path).toBe('/');
  });

  test('an app without a start page opens another path for it', () => {
    const router = routerOf({ start: '/first' });

    expect(router.state().path).toBe('/first');
    expect(location.hash).toBe('#/first');

    router.navigate('/a');
    router.navigate('/');

    expect(location.hash).toBe('#/first');
  });

  test('knows after a reload that it can go back', async () => {
    const before = routerOf();

    before.navigate('/a');
    before.destroy();

    const router = routerOf();

    expect(router.state()).toEqual({ path: '/a', canBack: true, canForward: false });

    await popped(router.back);

    expect(router.state()).toEqual({ path: '/', canBack: false, canForward: true });
  });

  test('tells its listeners; the state stays the same object between changes', () => {
    const router = routerOf();
    const paths: string[] = [];
    const end = router.subscribe(() => paths.push(router.state().path));

    expect(router.state()).toBe(router.state());
    router.navigate('/a');
    end();
    router.navigate('/b');

    expect(paths).toEqual(['/a']);
  });
});

describe('a guard', () => {
  const guarded = (router: HashRouter, answers: readonly boolean[]) => {
    const left = [...answers];
    const guard = {
      asked: 0,
      changed: true,
      isNeeded: () => guard.changed,
      ask: async () => {
        guard.asked += 1;

        return left.shift() ?? false;
      },
      discard: () => {
        guard.changed = false;
      },
    };

    return Object.assign(guard, { end: router.guard(guard) });
  };

  const unload = () => dispatchEvent(new Event('beforeunload', { cancelable: true }));

  test('is asked before a path is left, only while it is needed', async () => {
    const router = routerOf();
    const guard = guarded(router, [false, true]);

    router.navigate('/');
    expect(guard.asked).toBe(0);
    router.navigate('/a');
    // One question at a time.
    router.navigate('/b');
    await tick();
    expect(guard.asked).toBe(1);
    expect(router.state().path).toBe('/');
    expect(location.hash).toBe('#/');

    router.navigate('/a');
    await tick();
    expect(router.state().path).toBe('/a');
    router.navigate('/b');
    expect(router.state().path).toBe('/b');
    expect(guard.asked).toBe(2);
  });

  test('ended, or what it guards is gone: nothing is asked', () => {
    const router = routerOf();
    const guard = guarded(router, []);

    router.navigate('/a', { unasked: true });
    expect(router.state().path).toBe('/a');
    guard.changed = true;
    guard.end();
    router.navigate('/b');
    expect(router.state().path).toBe('/b');
    expect(guard.asked).toBe(0);
  });

  test('brings the browser back when the user stays, and follows it when not', async () => {
    const router = routerOf();

    router.navigate('/a');
    router.navigate('/b');
    router.navigate('/c');

    const guard = guarded(router, [false, true]);

    // There, and back again.
    await popped(() => history.go(-2));
    expect(router.state().path).toBe('/c');
    await popped(() => {});
    expect(location.hash).toBe('#/c');
    expect(router.state()).toEqual({ path: '/c', canBack: true, canForward: false });

    await popped(() => history.go(-2));
    await tick();
    expect(router.state()).toEqual({ path: '/a', canBack: true, canForward: true });
    expect(location.hash).toBe('#/a');
    expect(guard.asked).toBe(2);
  });

  test('is asked by the app\'s Back, and for a typed hash', async () => {
    const router = routerOf();

    router.navigate('/a');

    const guard = guarded(router, [false, false, true]);

    router.back();
    await tick();
    expect(location.hash).toBe('#/a');

    await popped(() => {
      location.hash = '#/typed';
    });
    await popped(() => {});
    expect(location.hash).toBe('#/a');
    expect(router.state().path).toBe('/a');

    await popped(router.back);
    expect(router.state().path).toBe('/');
    expect(guard.asked).toBe(3);
  });

  test('keeps the browser from closing the page', () => {
    const router = routerOf();
    const guard = guarded(router, []);

    expect(unload()).toBe(false);
    guard.changed = false;
    expect(unload()).toBe(true);
  });
});

describe('a part of the hash', () => {
  // A page's panel with the app in it, as the explorer's.
  const panelOf = (hidden: boolean) => {
    const panel = document.createElement('section');
    const element = document.createElement('div');

    panel.dataset['hashSegment'] = 'app';
    panel.hidden = hidden;
    panel.append(element);
    document.body.append(panel);

    return { panel, element };
  };

  test('its paths have the prefix, the start page is the prefix alone', () => {
    const router = routerOf({ prefix: 'app' });

    expect(location.hash).toBe('#app');
    expect(router.hrefOf('/')).toBe('#app');
    expect(router.hrefOf('/a')).toBe('#app/a');

    router.navigate('/a');

    expect(location.hash).toBe('#app/a');
  });

  test('another app\'s hash is not its own', async () => {
    const router = routerOf({ prefix: 'app' });

    router.navigate('/a');
    await popped(() => {
      location.hash = '#apple/b';
    });

    expect(router.state().path).toBe('/a');
  });

  test('Back skips the entries of another app', async () => {
    const router = routerOf({ prefix: 'app' });

    router.navigate('/a');
    await popped(() => {
      location.hash = '#other';
    });
    router.back();

    expect(location.hash).toBe('#app');
    expect(router.state()).toEqual({ path: '/', canBack: false, canForward: true });
  });

  test('hidden, it leaves the hash alone; shown again, it writes its path', async () => {
    const { panel, element } = panelOf(true);

    history.replaceState(null, '', '#other');

    const router = routerOf({ prefix: 'app', element });

    router.navigate('/a');

    expect(location.hash).toBe('#other');
    expect(router.state().path).toBe('/a');

    history.pushState(null, '', '#app');
    panel.hidden = false;
    await tick();

    expect(location.hash).toBe('#app/a');

    // The browser has no entry of the page before: the current one becomes it.
    router.back();

    expect(location.hash).toBe('#app');
    expect(router.state()).toEqual({ path: '/', canBack: false, canForward: true });
  });

  test('ended, it follows nothing', async () => {
    const router = routerOf({ prefix: 'app' });

    router.destroy();
    await popped(() => {
      location.hash = '#app/a';
    });

    expect(router.state().path).toBe('/');
  });
});

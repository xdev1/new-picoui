import { afterEach, describe, expect, it, vi } from 'vitest';

import type { AppRootElement as AppRootType, ToastsControllerConfig } from '../../../main/index.js';
import { AppRootElement, ToastsController } from '../../../main/index.js';
import { createTheme } from '../../../main/themes/index.js';

customElements.define('test-toasts-provider', class extends AppRootElement {});

let current: ToastsController | null = null;

// Every test starts with an empty page: no toast stack left behind.
afterEach(() => {
  current?.destroy();
  current = null;
  document.body.replaceChildren();
  document.documentElement.removeAttribute('style');
  document.body.removeAttribute('style');
});

const controller = (options: ToastsControllerConfig = {}, host?: Element) => {
  current = new ToastsController(host);
  current.configure(options);
  return current;
};

const container = () => document.querySelector<HTMLElement>('.toasts-container');

// The toasts in the DOM, oldest first (a leaving one stays there for its exit animation).
const hosts = () => [...(container()?.querySelectorAll<HTMLElement>('[data-id]') ?? [])];

const messages = () => hosts().map((host) => host.querySelector('[slot="content"]')?.textContent ?? '');

const closeButton = (host: HTMLElement) => host.shadowRoot!.querySelector<HTMLButtonElement>('button.close')!;

// Longer than a toast's exit animation (700 ms): a toast that went is gone by then.
const stays = async (expected: string[]) => {
  await new Promise((resolve) => setTimeout(resolve, 1000));
  expect(messages()).toEqual(expected);
};

const settle = async (expected: string[]) => {
  await vi.waitFor(() => expect(messages()).toEqual(expected), { timeout: 3000 });
};

describe('toasts', () => {
  it('a message, of a type', async () => {
    const toasts = controller();

    toasts.info('Saved');
    toasts.error('Failed');
    await settle(['Saved', 'Failed']);

    const [info, error] = hosts();
    expect(info!.getAttribute('type')).toBe('info');
    expect(error!.getAttribute('type')).toBe('error');
  });

  it('dismiss themselves after their duration', async () => {
    const toasts = controller();

    toasts.success({ message: 'Done', duration: 100 });
    await settle(['Done']);
    await settle([]);
  });

  it('stay with duration Infinity, and loading ones by default', async () => {
    const toasts = controller();

    toasts.info({ message: 'Sticky', duration: Infinity });
    toasts.loading('Working');
    await settle(['Sticky', 'Working']);
    await stays(['Sticky', 'Working']);
  });

  it('the handle: set() changes a toast in place, dismiss() removes it', async () => {
    const toasts = controller();
    const handle = toasts.loading('Uploading');

    await settle(['Uploading']);
    const host = hosts()[0];
    handle.set({ type: 'success', message: 'Uploaded', duration: Infinity });
    await settle(['Uploaded']);
    expect(hosts()[0]).toBe(host);
    expect(host!.getAttribute('type')).toBe('success');

    handle.dismiss();
    await settle([]);
  });

  it('the close button dismisses', async () => {
    const toasts = controller();

    toasts.info({ message: 'A', duration: Infinity });
    await settle(['A']);
    closeButton(hosts()[0]!).click();
    await settle([]);
  });

  it('dismissible: false has no close button and stays on Escape', async () => {
    const toasts = controller();

    toasts.info({ message: 'A', duration: Infinity, dismissible: false });
    await settle(['A']);
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await stays(['A']);
  });

  it('Escape dismisses the newest dismissible toast', async () => {
    const toasts = controller();

    toasts.info({ message: 'A', duration: Infinity });
    toasts.info({ message: 'B', duration: Infinity });
    await settle(['A', 'B']);
    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await settle(['A']);
  });

  it('an Escape that something else handled leaves the toasts alone (e.g. a dialog\'s)', async () => {
    const toasts = controller();

    toasts.info({ message: 'A', duration: Infinity });
    await settle(['A']);

    const handled = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
    document.body.addEventListener('keydown', (event) => event.preventDefault(), { once: true });
    document.body.dispatchEvent(handled);
    await stays(['A']);
  });

  it('an action runs its onClick and dismisses, unless it returns false', async () => {
    const toasts = controller();
    const undo = vi.fn();
    const keep = vi.fn(() => false);

    toasts.info({
      message: 'A',
      duration: Infinity,
      actions: [{ label: 'Keep', onClick: keep }, { label: 'Undo', onClick: undo }],
    });
    await settle(['A']);
    const [keepButton, undoButton] = [...hosts()[0]!.querySelectorAll<HTMLElement>('[slot="action"]')];

    keepButton!.click();
    expect(keep).toHaveBeenCalledOnce();
    await stays(['A']);

    undoButton!.click();
    expect(undo).toHaveBeenCalledOnce();
    await settle([]);
  });

  it('an action whose promise rejects keeps the toast, and the error is rethrown', async () => {
    const toasts = controller();
    const failure = new Error('offline');
    const errors: unknown[] = [];
    const onError = (event: ErrorEvent) => {
      errors.push(event.error);
      event.preventDefault();
    };
    window.addEventListener('error', onError);

    toasts.info({
      message: 'A',
      duration: Infinity,
      actions: [{ label: 'Retry', onClick: () => Promise.reject(failure) }],
    });
    await settle(['A']);
    hosts()[0]!.querySelector<HTMLElement>('[slot="action"]')!.click();

    await vi.waitFor(() => expect(errors).toEqual([failure]));
    window.removeEventListener('error', onError);
    await stays(['A']);
  });

  it('an async action dismisses when its promise resolves, not with false', async () => {
    const toasts = controller();
    let release!: (value: boolean | void) => void;

    toasts.info({
      message: 'A',
      duration: Infinity,
      actions: [{ label: 'Retry', onClick: () => new Promise((resolve) => (release = resolve)) }],
    });
    await settle(['A']);
    hosts()[0]!.querySelector<HTMLElement>('[slot="action"]')!.click();
    await stays(['A']);

    release();
    await settle([]);
  });

  it('maxVisible with overflow evict: the oldest goes', async () => {
    const toasts = controller({ maxVisible: 2 });

    for (const message of ['1', '2', '3']) {
      toasts.info({ message, duration: Infinity });
    }
    await settle(['2', '3']);
  });

  it('maxVisible with overflow queue: the next waits for a free place', async () => {
    const toasts = controller({ maxVisible: 2, overflow: 'queue' });

    const first = toasts.info({ message: '1', duration: Infinity });
    toasts.info({ message: '2', duration: Infinity });
    toasts.info({ message: '3', duration: Infinity });
    await settle(['1', '2']);

    first.dismiss();
    await settle(['2', '3']);
  });

  it('promise(): loading, then success with the value', async () => {
    const toasts = controller();
    let resolve!: (value: number) => void;
    const work = new Promise<number>((r) => (resolve = r));

    const result = toasts.promise(work, {
      loading: 'Saving',
      success: (count) => ({ message: `Saved ${count}`, duration: Infinity }),
      error: 'Failed',
    });
    await settle(['Saving']);
    resolve(3);

    expect(await result).toBe(3);
    await settle(['Saved 3']);
    expect(hosts()[0]!.getAttribute('type')).toBe('success');
  });

  it('promise(): an error, rethrown to the caller', async () => {
    const toasts = controller();
    const failure = new Error('nope');

    const result = toasts.promise(Promise.reject(failure), {
      loading: 'Saving',
      success: 'Saved',
      error: (error) => ({ message: `Failed: ${(error as Error).message}`, duration: Infinity }),
    });

    await expect(result).rejects.toBe(failure);
    await settle(['Failed: nope']);
    expect(hosts()[0]!.getAttribute('type')).toBe('error');
  });

  it('a duration not above 0 is a RangeError', () => {
    const toasts = controller();

    expect(() => toasts.info({ message: 'A', duration: 0 })).toThrow(RangeError);
    expect(() => toasts.info({ message: 'A', duration: -1 })).toThrow(RangeError);
  });

  it('maxVisible below 1 is a RangeError; Infinity is no limit', () => {
    expect(() => controller({ maxVisible: 0 })).toThrow(RangeError);
    expect(() => controller({ maxVisible: Infinity })).not.toThrow();
    expect(() => controller().configure({ maxVisible: 0.5 })).toThrow(RangeError);
  });

  it('dismissAll() removes all; destroy() removes the stack', async () => {
    const toasts = controller();

    toasts.info({ message: 'A', duration: Infinity });
    toasts.info({ message: 'B', duration: Infinity });
    await settle(['A', 'B']);
    toasts.dismissAll();
    await settle([]);

    toasts.destroy();
    current = null;
    await vi.waitFor(() => expect(container()).toBeNull());
  });

  it('configure() changes the placement of the live stack', async () => {
    const toasts = controller({ placement: 'top-start' });

    toasts.info({ message: 'A', duration: Infinity });
    await settle(['A']);
    const host = hosts()[0];
    const top = container()!.getBoundingClientRect().top;

    toasts.configure({ placement: 'bottom-end' });
    await vi.waitFor(() => expect(container()!.getBoundingClientRect().top).toBeGreaterThan(top));
    expect(hosts()[0]).toBe(host);
  });

  it('by default, announced in a persistent region, by severity', async () => {
    const toasts = controller();

    toasts.error({ message: 'Disk full', duration: Infinity });
    await settle(['Disk full']);

    const assertive = container()!.querySelector('[aria-live="assertive"]');
    await vi.waitFor(() => expect(assertive?.textContent).toContain('Disk full'));
    expect(hosts()[0]!.getAttribute('role')).toBe('none');
  });
});

describe('toasts and the keyboard', () => {
  it('a toast with the focus does not go away; it runs on when the focus leaves', async () => {
    const toasts = controller();
    const outside = document.createElement('button');
    document.body.append(outside);

    toasts.info({ message: 'A', duration: 300, actions: [{ label: 'Undo' }] });
    await settle(['A']);
    hosts()[0]!.querySelector<HTMLElement>('[slot="action"]')!.focus();

    await stays(['A']);
    outside.focus();
    await settle([]);
  });
});

describe('toasts and swiping', () => {
  // A drag of the toast toward its edge (the default placement: bottom-end, so to the right).
  const drag = async (host: HTMLElement, pointerType: string, holdMs = 0) => {
    const { left, top } = host.getBoundingClientRect();
    const at = (type: string, x: number) =>
      host.dispatchEvent(
        new PointerEvent(type, {
          pointerType,
          clientX: x,
          clientY: top + 5,
          bubbles: true,
          composed: true,
          isPrimary: true,
        }),
      );

    at('pointerdown', left + 10);
    if (holdMs) {
      await new Promise((resolve) => setTimeout(resolve, holdMs));
    }
    at('pointermove', left + 100);
    at('pointermove', left + 400);
    at('pointerup', left + 400);
  };

  it('a touch swipe closes the toast', async () => {
    const toasts = controller();

    toasts.info({ message: 'A', duration: Infinity });
    await settle(['A']);
    await drag(hosts()[0]!, 'touch');
    await settle([]);
  });

  it('a mouse drag does not: it selects the text', async () => {
    const toasts = controller();

    toasts.info({ message: 'A', duration: Infinity });
    await settle(['A']);
    await drag(hosts()[0]!, 'mouse');
    await stays(['A']);
  });

  it('a long press first does not: it selects the text', async () => {
    const toasts = controller();

    toasts.info({ message: 'A', duration: Infinity });
    await settle(['A']);
    await drag(hosts()[0]!, 'touch', 600);
    await stays(['A']);
  });
});

describe('the provider', () => {
  it('the stack is mounted in the page\'s provider and has its theme, also after a change', async () => {
    const provider = document.createElement('test-toasts-provider') as AppRootType;
    provider.theme = createTheme({ fieldBackgroundColor: 'rgb(1, 2, 3)' });
    document.body.append(provider);

    controller().info('Saved');
    await settle(['Saved']);

    const background = () => getComputedStyle(hosts()[0]!).backgroundColor;

    expect(container()!.parentElement).toBe(provider);
    expect(background()).toBe('rgb(1, 2, 3)');

    provider.theme = createTheme({ fieldBackgroundColor: 'rgb(3, 2, 1)' });
    await vi.waitFor(() => expect(background()).toBe('rgb(3, 2, 1)'));
  });

  it('the texts of the provider\'s adapter, and a language change renders again', async () => {
    const listeners = new Set<() => void>();
    let language = 'en';
    const GERMAN: Record<string, string> = { toastDismiss: 'Ausblenden', toastError: 'Fehler' };
    const provider = document.createElement('test-toasts-provider') as AppRootType;

    provider.i18n = {
      currentLocale: () => language,
      translate: (namespace, key) => (namespace === 'ui' && language === 'de' ? (GERMAN[key] ?? null) : null),
      onChange: (listener) => {
        listeners.add(listener);
        return () => listeners.delete(listener);
      },
    };
    document.body.append(provider);

    controller({ autoTitles: true }).error('Failed');
    await settle(['Failed']);

    const title = () => hosts()[0]!.querySelector('[slot="title"]')?.textContent;
    expect(title()).toBe('Error');
    expect(closeButton(hosts()[0]!).getAttribute('aria-label')).toBe('Dismiss notification');

    language = 'de';
    listeners.forEach((listener) => listener());
    await vi.waitFor(() => expect(title()).toBe('Fehler'));
    expect(closeButton(hosts()[0]!).getAttribute('aria-label')).toBe('Ausblenden');
  });

  it('host: the stack goes into the provider it is in, across shadow roots; without one into the body', async () => {
    const provider = document.createElement('test-toasts-provider');
    const outer = document.createElement('div');
    const host = document.createElement('span');

    outer.attachShadow({ mode: 'open' }).append(host);
    provider.append(outer);
    document.body.append(provider);

    controller({}, host).info('There');
    await settle(['There']);
    expect(container()!.parentElement).toBe(provider);

    current!.destroy();
    provider.remove();
    controller().info('Body');
    await settle(['Body']);
    expect(container()!.parentElement).toBe(document.body);
  });
});

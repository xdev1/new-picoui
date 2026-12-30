import type { I18nAdapter, Theme } from '../../index.js';

export type { ProviderHandle, UiContextValue };
export {
  announceAppRoot,
  assignProvider,
  ContextRequestEvent,
  createProviderHandle,
  overlayTarget,
  overlayTargetOf,
  providerConnected,
  providerDisconnected,
  requestUiConfig,
  setProviderElement,
  uiContext,
};

// What a provider gives: what it leaves out is none (English, the default theme).
type UiContextValue = {
  i18n?: I18nAdapter | undefined;
  theme?: Theme | undefined;
};

// `provider`: the provider element that answers.
type UiContextCallback = (value: UiContextValue, unsubscribe: () => void, provider: Element) => void;

// A provider as a framework's tree knows it (React's context, Vue's `provide`): the provider element of an
// `AppRoot` component, `null` while that component has none yet.
type ProviderHandle = {
  element: Element | null;
};

// A consumer's request while it runs: whom it asked last, and how to ask again.
type ActiveRequest = {
  readonly host: Element;
  provider: Element | undefined;
  ask: () => void;
};

// The key of the forms' context (the context protocol of the Web Components Community Group: `context-request`,
// `context-provider`). Internal: only this package's provider answers it.
const uiContext = Symbol('ui');

// The connected provider elements: an overlay (a dialog) that the app gives no place goes into the page's provider, so
// it has the page's theme and texts.
const providers = new Set<Element>();

// The requests that run, and the elements a framework's component gave its provider (see `assignProvider`).
const requests = new Set<ActiveRequest>();
const assigned = new WeakMap<Element, ProviderHandle>();

function providerConnected(provider: Element): void {
  providers.add(provider);
}

function providerDisconnected(provider: Element): void {
  providers.delete(provider);
}

/**
 * Where an overlay is mounted when the app names no place: the page's provider (the first in the document that is in
 * no other provider and is shown), so the overlay has its theme and texts; `document.body` without one. Not a hidden
 * one (a closed tab's): a dialog in it would not show, even in the top layer.
 */
function overlayTarget(): ParentNode {
  return pageProvider() ?? document.body;
}

/**
 * Where an overlay of a controller made for `host` is mounted: the provider `host` is in (its nearest
 * `<ui-app-root>`, across shadow roots, also one a framework's tree gave it; `host` itself when it is one), else
 * the page's (`overlayTarget()`). Asked each time, so a moved host takes the provider it lands in.
 */
function overlayTargetOf(host: Element | undefined): ParentNode {
  if (host === undefined) {
    return overlayTarget();
  }

  if (providers.has(host)) {
    return host;
  }

  let found: Element | undefined;

  host.dispatchEvent(
    new ContextRequestEvent(uiContext, host, (_value, unsubscribe, provider) => {
      found = provider;
      unsubscribe();
    }),
  );

  return found ?? overlayTarget();
}

// The page's provider: the first in the document that is in no other provider and is shown.
function pageProvider(): Element | undefined {
  const inDocument = [...providers].filter((provider) => provider.getRootNode() === document && isShown(provider));

  const outermost = inDocument.filter(
    (provider) => !inDocument.some((other) => other !== provider && other.contains(provider)),
  );

  outermost.sort((a, b) => ((a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0 ? -1 : 1));

  return outermost[0];
}

// Whether no element around it (or itself) is `display: none`. Not `checkVisibility()`: a provider has no box
// (`display: contents`), which it reports as hidden.
function isShown(element: Element): boolean {
  for (let each: Element | null = element; each !== null; each = each.parentElement) {
    if (getComputedStyle(each).display === 'none') {
      return false;
    }
  }

  return true;
}

// A consumer asks the providers above it (across shadow roots); the nearest one with its key answers and stops it.
class ContextRequestEvent extends Event {
  readonly context: unknown;

  readonly contextTarget: Element;

  readonly callback: UiContextCallback;

  readonly subscribe = true;

  constructor(context: unknown, contextTarget: Element, callback: UiContextCallback) {
    super('context-request', { bubbles: true, composed: true });
    this.context = context;
    this.contextTarget = contextTarget;
    this.callback = callback;
  }
}

// A provider that was connected (or defined) after its consumers: they ask again.
class ContextProviderEvent extends Event {
  readonly context: unknown;

  readonly contextTarget: Element;

  constructor(context: unknown, contextTarget: Element) {
    super('context-provider', { bubbles: true, composed: true });
    this.context = context;
    this.contextTarget = contextTarget;
  }
}

/**
 * Asks the nearest provider for the config, and follows its changes: `callback` is called at once (with `{}` when no
 * provider answers) and again on every change. Returns the function that ends it (on disconnect).
 *
 * The nearest provider is the one the element is in: by the document, or by the tree of the app's framework for the
 * element of a component (`assignProvider`). An element in no provider has none: English texts, the default theme.
 */
function requestUiConfig(host: Element, callback: (value: UiContextValue) => void): () => void {
  let unsubscribe: (() => void) | undefined;
  // The answers of a provider asked before count no longer.
  let current: ContextRequestEvent | undefined;

  const request: ActiveRequest = {
    host,
    provider: undefined,
    ask: () => {
      unsubscribe?.();
      unsubscribe = undefined;
      request.provider = undefined;

      const event = new ContextRequestEvent(uiContext, host, (value, end, provider) => {
        if (event === current) {
          unsubscribe = end;
          request.provider = provider;
          callback(value);
        } else {
          end();
        }
      });

      current = event;
      host.dispatchEvent(event);

      if (request.provider === undefined) {
        callback({});
      }
    },
  };

  followProviders();
  requests.add(request);
  request.ask();

  return () => {
    requests.delete(request);
    current = undefined;
    unsubscribe?.();
  };
}

let followsProviders = false;

// A provider that was connected (or defined) after its consumers: those without one ask again.
function followProviders(): void {
  if (followsProviders) {
    return;
  }

  followsProviders = true;

  document.addEventListener('context-provider', (event) => {
    if (event instanceof ContextProviderEvent && event.context === uiContext) {
      for (const request of [...requests]) {
        if (request.provider === undefined) {
          request.ask();
        }
      }
    }
  });
}

function createProviderHandle(): ProviderHandle {
  return { element: null };
}

/**
 * The element of a framework's component belongs to the provider of the framework's tree, wherever it is in the
 * document (a portal appended to the body): its own request, and those of the elements inside it (its shadow root,
 * its content), go to that provider's element. Returns the function that ends it.
 */
function assignProvider(host: Element, handle: ProviderHandle): () => void {
  const relay = (event: Event) => {
    const provider = handle.element;

    // Without the provider's element yet, and for that provider's own request: the way of the document.
    if (
      !(event instanceof ContextRequestEvent) || event.context !== uiContext || provider === null
      || event.contextTarget === provider
    ) {
      return;
    }

    event.stopPropagation();
    provider.dispatchEvent(new ContextRequestEvent(uiContext, event.contextTarget, event.callback));
  };

  host.addEventListener('context-request', relay);
  assigned.set(host, handle);
  askAgain(handle);

  return () => {
    host.removeEventListener('context-request', relay);

    if (assigned.get(host) === handle) {
      assigned.delete(host);
    }
  };
}

// The provider element of a framework's provider, once it has one: what was assigned to it before asks again.
function setProviderElement(handle: ProviderHandle, element: Element | null): void {
  if (handle.element !== element) {
    handle.element = element;
    askAgain(handle);
  }
}

// The requests from inside the elements assigned to a provider that another one answered, or none: asked again.
function askAgain(handle: ProviderHandle): void {
  const provider = handle.element;

  if (provider === null) {
    return;
  }

  for (const request of [...requests]) {
    if (request.provider !== provider && handleOf(request.host) === handle) {
      request.ask();
    }
  }
}

// The provider of the nearest element around `element` (or itself) that has one assigned, across shadow roots.
function handleOf(element: Element): ProviderHandle | undefined {
  for (
    let node: Node | null = element;
    node !== null;
    node = node.parentNode ?? (node as Partial<ShadowRoot>).host ?? null
  ) {
    const handle = node instanceof Element ? assigned.get(node) : undefined;

    if (handle !== undefined) {
      return handle;
    }
  }

  return undefined;
}

function announceAppRoot(provider: Element): void {
  provider.dispatchEvent(new ContextProviderEvent(uiContext, provider));
}

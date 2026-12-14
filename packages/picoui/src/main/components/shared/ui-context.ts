import type { I18nAdapter, UiTheme } from '../../index.js';

export type { UiContextValue };
export {
  announceAppRoot,
  ContextRequestEvent,
  overlayTarget,
  providerConnected,
  providerDisconnected,
  requestUiConfig,
  uiContext,
};

// What a provider gives: what it leaves out is none (English, the default theme).
type UiContextValue = {
  i18n?: I18nAdapter;
  theme?: UiTheme;
};

type UiContextCallback = (value: UiContextValue, unsubscribe: () => void) => void;

// The key of the forms' context (the context protocol of the Web Components Community Group: `context-request`,
// `context-provider`). Internal: only this package's provider answers it.
const uiContext = Symbol('ui');

// The connected provider elements: an overlay (a dialog) that the app gives no place goes into the page's provider, so
// it has the page's theme and texts; and an element outside every provider asks the page's.
const providers = new Set<Element>();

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
 * An element outside every provider (in a portal of the app's framework, appended to the body) asks the page's
 * provider: so an app with one provider has one look and one language, wherever its elements are in the document.
 * Not a provider itself: one outside every other is a root, and inherits nothing.
 */
function requestUiConfig(host: Element, callback: (value: UiContextValue) => void): () => void {
  let unsubscribe: (() => void) | undefined;

  const request = () => {
    const event = new ContextRequestEvent(uiContext, host, (value, end) => {
      unsubscribe = end;
      callback(value);
    });

    host.dispatchEvent(event);

    if (unsubscribe === undefined && !providers.has(host)) {
      // The page's provider answers a request that reaches it, whoever asks.
      pageProvider()?.dispatchEvent(event);
    }
  };

  request();

  if (unsubscribe !== undefined) {
    return unsubscribe;
  }

  callback({});

  const retry = (event: Event) => {
    if (event instanceof ContextProviderEvent && event.context === uiContext) {
      request();

      if (unsubscribe !== undefined) {
        document.removeEventListener('context-provider', retry);
      }
    }
  };

  document.addEventListener('context-provider', retry);

  return () => {
    document.removeEventListener('context-provider', retry);
    unsubscribe?.();
  };
}

function announceAppRoot(provider: Element): void {
  provider.dispatchEvent(new ContextProviderEvent(uiContext, provider));
}

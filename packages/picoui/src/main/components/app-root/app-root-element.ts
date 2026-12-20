import type { I18nAdapter, UiTheme } from '../../index.js';
import { ElementBase } from '../shared/element-base.js';
import type { UiContextValue } from '../shared/ui-context.js';
import {
  announceAppRoot,
  ContextRequestEvent,
  providerConnected,
  providerDisconnected,
  requestUiConfig,
  uiContext,
} from '../shared/ui-context.js';

export { AppRootElement };

const STYLE = ':host { display: contents; }';

/**
 * The i18n adapter and the theme of the fields and buttons inside it (also inside their shadow roots): they ask the
 * nearest provider when connected, and follow its changes in place. What it leaves out (`null`) is the outer
 * provider's; without any provider, English texts and the default theme.
 *
 * The app registers it under a tag of its choice:
 * ```ts
 * customElements.define('ui-app-root', AppRootElement);
 * ```
 * ```html
 * <ui-app-root .i18n=${i18nAdapter} .theme=${theme}>…</app-root>
 * ```
 *
 * It takes no space (`display: contents`).
 */
class AppRootElement extends ElementBase {
  #i18n: I18nAdapter | null = null;

  #theme: UiTheme | null = null;

  #outer: UiContextValue = {};

  readonly #consumers = new Set<(value: UiContextValue) => void>();

  #endOuter: (() => void) | undefined;

  constructor() {
    super();

    const root = this.attachShadow({ mode: 'open' });
    const sheet = new CSSStyleSheet();

    sheet.replaceSync(STYLE);
    root.adoptedStyleSheets = [sheet];
    root.append(document.createElement('slot'));

    this.addEventListener('context-request', (event) => {
      // Its own request goes to the outer provider.
      if (
        !(event instanceof ContextRequestEvent) || event.context !== uiContext || event.contextTarget === this
      ) {
        return;
      }

      const callback = (value: UiContextValue) => event.callback(value, unsubscribe);
      const unsubscribe = () => this.#consumers.delete(callback);

      event.stopPropagation();
      this.#consumers.add(callback);
      callback(this.#value());
    });
  }

  /**
   * The app's i18n adapter for the fields inside; `null` (the default): the outer provider's, else none.
   * It must stay the same object while nothing changes (a new one renders every field anew); a change of the language
   * is the adapter's `onChange`.
   */
  get i18n(): I18nAdapter | null {
    return this.#i18n;
  }

  set i18n(value: I18nAdapter | null) {
    if (value !== this.#i18n) {
      this.#i18n = value;
      this.#notify();
    }
  }

  /**
   * The look of the fields inside (`createUiTheme()` of `picoui/themes`); `null` (the default): the outer
   * provider's, else the default. Compared by its values: a new object with the same values changes nothing.
   */
  get theme(): UiTheme | null {
    return this.#theme;
  }

  set theme(value: UiTheme | null) {
    if (!sameTheme(value, this.#theme)) {
      this.#theme = value;
      this.#notify();
    }
  }

  connectedCallback(): void {
    // Known as a provider first: its own request must not go to the page's provider (it may be that one), and the
    // elements it announces itself to ask the page's.
    providerConnected(this);

    this.#endOuter = requestUiConfig(this, (outer) => {
      this.#outer = outer;
      this.#notify();
    });

    announceAppRoot(this);
  }

  disconnectedCallback(): void {
    providerDisconnected(this);
    this.#endOuter?.();
    this.#endOuter = undefined;
    this.#outer = {};
  }

  #value(): UiContextValue {
    return { i18n: this.#i18n ?? this.#outer.i18n, theme: this.#theme ?? this.#outer.theme };
  }

  #notify(): void {
    const value = this.#value();

    for (const consumer of this.#consumers) {
      consumer(value);
    }
  }
}

function sameTheme(a: UiTheme | null, b: UiTheme | null): boolean {
  return a === b || (a !== null && b !== null && JSON.stringify(a) === JSON.stringify(b));
}

import type { I18nAdapter, UiTheme } from '../../index.js';
import { DEFAULT_THEME } from '../../themes/default.js';
import { requestUiConfig } from './ui-context.js';

export { UiConfigLink };

type UiConfigListeners = {
  // The adapter or the theme changed (a provider's, or the element moved to another one).
  config: () => void;
  // The adapter's language changed.
  texts: () => void;
};

// An element's adapter and theme: the nearest provider's, else none and the default theme. Connected, it follows the
// provider and the adapter's `onChange`.
class UiConfigLink {
  readonly #listeners: UiConfigListeners;

  #i18n: I18nAdapter | undefined;

  #theme: UiTheme = DEFAULT_THEME;

  #host: Element | undefined;

  #endRequest: (() => void) | undefined;

  #endTexts: (() => void) | undefined;

  constructor(listeners: UiConfigListeners) {
    this.#listeners = listeners;
  }

  get i18n(): I18nAdapter | undefined {
    return this.#i18n;
  }

  get theme(): UiTheme {
    return this.#theme;
  }

  // On connect: asks the provider (which may change the config at once), then follows the adapter.
  connect(host: Element): void {
    this.#request(host);
    this.#endTexts = this.#i18n?.onChange?.(() => this.#listeners.texts());
    this.#host = host;
  }

  disconnect(): void {
    this.#host = undefined;
    this.#endRequest?.();
    this.#endRequest = undefined;
    this.#endTexts?.();
    this.#endTexts = undefined;
  }

  // Asks again while connected (a provider the request did not reach: React's, across a portal).
  ask(): void {
    if (this.#host !== undefined) {
      this.#endRequest?.();
      this.#request(this.#host);
    }
  }

  #request(host: Element): void {
    this.#endRequest = requestUiConfig(host, (value) => {
      const i18n = value.i18n;
      const theme = value.theme ?? DEFAULT_THEME;

      if (i18n === this.#i18n && theme === this.#theme) {
        return;
      }

      if (i18n !== this.#i18n && this.#host !== undefined) {
        this.#endTexts?.();
        this.#endTexts = i18n?.onChange?.(() => this.#listeners.texts());
      }

      this.#i18n = i18n;
      this.#theme = theme;
      this.#listeners.config();
    });
  }
}

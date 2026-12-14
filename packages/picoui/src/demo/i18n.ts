import type { I18nAdapter } from '../main/index.js';

export { demoI18nAdapter };

// The demo's i18n: the page's language (`<html lang>`), German texts written out by hand (an app renders the
// MessageFormat 2 messages of `locales/` with its i18n library instead).
const GERMAN: Record<string, (params: Readonly<Record<string, unknown>> | null) => string> = {
  valueMissing: () => 'Bitte füllen Sie dieses Feld aus.',
  valueMissingCheckbox: () => 'Bitte aktivieren Sie dieses Kontrollkästchen.',
  valueMissingOption: () => 'Bitte wählen Sie eine Option.',
  tooShort: (params) => `Bitte geben Sie mindestens ${String(params?.['count'])} Zeichen ein.`,
  tooLong: (params) => `Bitte geben Sie höchstens ${String(params?.['count'])} Zeichen ein.`,
  badInput: () => 'Bitte geben Sie eine Zahl ein.',
  rangeUnderflow: (params) => `Der Wert muss mindestens ${Number(params?.['min']).toLocaleString('de-DE')} sein.`,
  rangeOverflow: (params) => `Der Wert darf höchstens ${Number(params?.['max']).toLocaleString('de-DE')} sein.`,
};

const demoI18nAdapter: I18nAdapter = {
  currentLocale: () => document.documentElement.lang || 'en-US',
  translate: (namespace, key, params, locale) =>
    namespace === 'ui' && locale.startsWith('de') ? GERMAN[key]?.(params) ?? null : null,
  onChange: (listener) => {
    const observer = new MutationObserver(listener);

    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });

    return () => observer.disconnect();
  },
};

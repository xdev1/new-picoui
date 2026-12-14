import DE from '../../../locales/date-picker/de.json' with { type: 'json' };
import type { DatePickerTextKey, I18nAdapter } from '../../main/components/date-field/date-picker/index.js';
import { constant } from '../../main/components/shared/utils.js';

export { createDemoI18n, setDemoLocale };

// The demo's translations: the package's own German texts. They have no values yet, so their MessageFormat 2 messages
// are plain texts (the demo has no MessageFormat). English is missing on purpose: the component's own texts are the
// defaults.
const GERMAN = constant<Readonly<Record<DatePickerTextKey, string>>>({ ...DE });

const TRANSLATIONS = constant<Readonly<Record<string, Readonly<Record<string, string>>>>>({ de: GERMAN });

// The demo's own locale (its "Locale" select); `null`: the page's (`<html lang>`).
let demoLocale: string | null = null;
const listeners = new Set<() => void>();

function setDemoLocale(locale: string | null): void {
  demoLocale = locale;

  for (const listener of listeners) {
    listener();
  }
}

// A minimal adapter: the locale is the demo's, else the `lang` of `<html>`; the texts are looked up by language
// (`de-CH` uses `de`).
function createDemoI18n(): I18nAdapter {
  const root = document.documentElement;
  const currentLocale = () => demoLocale ?? (root.lang || 'en-US');

  return {
    currentLocale,
    translate: (namespace, key) =>
      namespace === 'datePicker' ? TRANSLATIONS[currentLocale().split('-')[0] ?? '']?.[key] ?? null : null,

    // A change of `<html lang>` or of the demo's locale is a change of the language.
    onChange: (listener) => {
      const observer = new MutationObserver(listener);

      observer.observe(root, { attributes: true, attributeFilter: ['lang'] });
      listeners.add(listener);

      return () => {
        observer.disconnect();
        listeners.delete(listener);
      };
    },
  };
}

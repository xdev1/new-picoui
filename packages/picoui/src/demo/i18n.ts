import datePicker from '../../locales/date-picker/de.json' with { type: 'json' };
import ui from '../../locales/de.json' with { type: 'json' };
import fileUpload from '../../locales/file-upload/de.json' with { type: 'json' };
import type { I18nAdapter } from '../main/index.js';

export { germanI18n };

const messages: Readonly<Record<string, Readonly<Record<string, string>>>> = { ui, datePicker, fileUpload };

// The i18n of an app that is always German, for the examples "In another language". The demo itself is English.
const germanI18n: I18nAdapter = {
  currentLocale: () => 'de-DE',
  translate: (namespace, key, params, locale) => {
    const message = messages[namespace ?? '']?.[key];

    return message === undefined ? null : render(message, params ?? {}, locale);
  },
};

// A message of `locales/`: only what they use of MessageFormat 2 (a plural by `count`, values, numbers). An app has its
// i18n library for it.
function render(message: string, params: Readonly<Record<string, unknown>>, locale: string): string {
  const plural = /^\.input .* one \{\{(.*)\}\} \* \{\{(.*)\}\}$/.exec(message);
  const one = new Intl.PluralRules(locale).select(Number(params['count'])) === 'one';
  const pattern = plural === null ? message : plural[one ? 1 : 2]!;

  return pattern.replaceAll(/\{\$(\w+)[^}]*\}/g, (_match, name: string) => {
    const value = params[name];

    return typeof value === 'number' ? value.toLocaleString(locale) : String(value);
  });
}

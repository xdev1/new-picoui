import type { AnyEntity, FieldMessage } from 'domain-spec';

import type { I18nAdapter } from 'picoui';

import type { AppTexts } from '../api/index.js';
import { humanize, textKey } from '../shared/utils.js';
import { en } from './en.js';

export type { KitTextKey, KitTexts };
export { createTexts };

/** The namespace of the kit's texts for the adapter. */
const KIT_NAMESPACE = 'appKit';

/** Without an adapter: English and `en-US` formatting. */
const DEFAULT_LOCALE = 'en-US';

type KitTextKey = keyof typeof en;

type Params = Readonly<Record<string, unknown>>;

/** The texts in the adapter's language: the kit's, the app's labels and texts, the backend's messages. */
type KitTexts = {
  readonly locale: string;
  /** A text of the kit's. */
  kit(key: KitTextKey, params?: Params): string;
  /** A text of the app's by its key; `null` when there is none. */
  app(key: string, params?: Params): string | null;
  /** A label of the app's by its parts (`organization`, `address.city`), else the last part made readable. */
  label(...parts: readonly string[]): string;
  /** An entity's name, one or several. */
  entity(entity: AnyEntity, plural?: boolean): string;
  /** A message of the backend or a check: a key of the kit's, else of the app's, else the text itself. */
  message(message: FieldMessage): string;
};

function createTexts(adapter: I18nAdapter | undefined, master: AppTexts): KitTexts {
  const locale = adapter?.currentLocale() ?? DEFAULT_LOCALE;

  const kit = (key: KitTextKey, params: Params = {}) => {
    const text = en[key] as (values: Params, locale: string) => string;

    return adapter?.translate(KIT_NAMESPACE, key, params, locale) ?? text(params, locale);
  };

  // The app's own English text: as it is, or a function of its values.
  const english = (key: string, params: Params) => {
    const text = master[key];

    return typeof text === 'function'
      ? (text as (values: Params, locale: string) => string)(params, locale)
      : text ?? null;
  };

  const app = (key: string, params: Params = {}) =>
    adapter?.translate(null, key, params, locale) ?? english(key, params);

  const label = (...parts: readonly string[]) =>
    app(textKey(...parts)) ?? humanize(parts.at(-1)?.split('.').at(-1) ?? '');

  return {
    locale,
    kit,
    app,
    label,
    entity: (entity, plural = false) =>
      plural ? (app(textKey(entity.name, 'plural')) ?? `${humanize(entity.name)}s`) : label(entity.name),
    message: ({ key, params }) => (key in en ? kit(key as KitTextKey, params) : (app(key, params) ?? key)),
  };
}

import { useEffect, useMemo, useState } from 'react';

import type { I18nAdapter } from 'picoui/react';

import type { AnyEntity, AppTexts, FieldMessage } from '../api/index.js';
import { useKit } from '../shared/context.js';
import { humanize, textKey } from '../shared/utils.js';
import { EN } from './en.js';

export type { KitTextKey, KitTexts };
export { createTexts, KIT_NAMESPACE, useKitTexts };

/** The namespace of the kit's texts for the adapter. */
const KIT_NAMESPACE = 'appKit';

/** Without an adapter: English and `en-US` formatting. */
const DEFAULT_LOCALE = 'en-US';

type KitTextKey = keyof typeof EN;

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
    const english = EN[key] as (values: Params, locale: string) => string;

    return adapter?.translate(KIT_NAMESPACE, key, params, locale) ?? english(params, locale);
  };

  const app = (key: string, params: Params = {}) =>
    adapter?.translate(null, key, params, locale) ?? master[key] ?? null;

  const label = (...parts: readonly string[]) =>
    app(textKey(...parts)) ?? humanize(parts.at(-1)?.split('.').at(-1) ?? '');

  return {
    locale,
    kit,
    app,
    label,
    entity: (entity, plural = false) =>
      plural ? (app(textKey(entity.name, 'plural')) ?? `${humanize(entity.name)}s`) : label(entity.name),
    message: ({ key, params }) => (key in EN ? kit(key as KitTextKey, params) : (app(key, params) ?? key)),
  };
}

/** The texts of the app's adapter (its `AppRoot`'s `i18n`), following a change of its language. */
function useKitTexts(): KitTexts {
  const { i18n, app } = useKit();
  const [version, setVersion] = useState(0);

  useEffect(() => i18n?.onChange?.(() => setVersion((count) => count + 1)), [i18n]);

  // `version`: a new language, new texts.
  // biome-ignore lint/correctness/useExhaustiveDependencies: the version is the reason to make them anew.
  return useMemo(() => createTexts(i18n, app?.texts ?? {}), [i18n, app, version]);
}

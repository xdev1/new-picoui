import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';

import { appKitResources } from './texts.js';

export type { MicroAppTextKey };
export { useTexts };

type MicroAppTextKey = keyof (typeof appKitResources)['en']['appKit'];

// The texts of the namespace `appKit`, from the app's i18next instance, following its language. Typed by the
// package's own keys, whatever types the app declares for its resources (`CustomTypeOptions`). Without an i18next
// instance (no `I18nextProvider`, e.g. a form outside a micro-app), the English texts.
function useTexts(): { text: (key: MicroAppTextKey) => string; t: TFunction } {
  const { i18n } = useTranslation();

  if (typeof i18n.getFixedT !== 'function') {
    const english = ((key: string) => appKitResources.en.appKit[key as MicroAppTextKey] ?? key) as TFunction;

    return { text: (key) => appKitResources.en.appKit[key], t: english };
  }

  const t = i18n.getFixedT(null, 'appKit' as never) as unknown as TFunction;

  return { text: (key) => t(key as never) as unknown as string, t };
}

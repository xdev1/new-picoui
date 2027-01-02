import { useMemo } from 'react';

import { localeOf, localizerOf } from 'picoui/internal';
import { useI18n } from 'picoui/react/internal';

import { en } from './en.js';

export type { CrudTexts };
export { useTexts };

type CrudTexts = {
  readonly text: ReturnType<typeof localizerOf<typeof en>>;
  readonly locale: string;
};

/** The package's texts (the adapter's namespace `picoCrud`) and the locale, of the `AppRoot` around. */
function useTexts(): CrudTexts {
  const i18n = useI18n();

  return useMemo(
    () => ({ text: localizerOf('picoCrud', en, i18n ?? undefined), locale: localeOf(i18n ?? undefined) }),
    [
      i18n,
    ],
  );
}

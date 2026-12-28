import { useEffect, useMemo, useState } from 'react';

import type { KitTexts } from '../../texts/texts.js';
import { createTexts } from '../../texts/texts.js';
import { useKit } from '../shared/context.js';

export { useKitTexts };

/** The texts of the app's adapter (its `AppRoot`'s `i18n`), following a change of its language. */
function useKitTexts(): KitTexts {
  const { i18n, app } = useKit();
  const [version, setVersion] = useState(0);

  useEffect(() => i18n?.onChange?.(() => setVersion((count) => count + 1)), [i18n]);

  // `version`: a new language, new texts.
  // biome-ignore lint/correctness/useExhaustiveDependencies: the version is the reason to make them anew.
  return useMemo(() => createTexts(i18n, app?.texts ?? {}), [i18n, app, version]);
}

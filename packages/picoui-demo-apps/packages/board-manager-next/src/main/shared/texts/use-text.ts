import { useTexts } from 'app-kit/react';
import { useCallback } from 'react';

import type { en } from './en.js';

export type { Translate };
export { useText };

type Texts = typeof en;

type ParamsOf<K extends keyof Texts> = Texts[K] extends (params: infer P, ...rest: never) => string ? [params: P] : [];

/** Gives a text of the app's own components by its key, with its values. */
type Translate = <K extends keyof Texts>(key: K, ...params: ParamsOf<K>) => string;

/** The texts of the app's own components, in the language of its adapter; their keys and values are checked. */
function useText(): Translate {
  const texts = useTexts();

  return useCallback<Translate>(
    (key, ...[params]) => texts.app(key, params as Readonly<Record<string, unknown>> | undefined) ?? key,
    [texts],
  );
}

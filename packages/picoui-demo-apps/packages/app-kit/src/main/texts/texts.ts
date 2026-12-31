import type { Problem, WriteError } from 'domain-spec';

import type { I18nAdapter } from 'picoui';

import { en } from './en.js';

export type { ViewTexts };
export { createViewTexts };

/** The namespace of the kit's texts for the adapter. */
const KIT_NAMESPACE = 'appKit';

/** Without an adapter: English and `en-US` formatting. */
const DEFAULT_LOCALE = 'en-US';

type KitTextKey = keyof typeof en;

type Params = Readonly<Record<string, unknown>>;

/** The texts the views have of their own, in the adapter's language. */
type ViewTexts = {
  readonly locale: string;
  kit(key: KitTextKey, params?: Params): string;
  /** What is wrong with a value: the kit's text, else the app's, whose key is the code. */
  problem(problem: Problem): string;
  /** Why a change was refused. */
  error(error: WriteError): string;
};

type Known = readonly [key: KitTextKey, count?: 'min' | 'max'];

// The codes of `domain-spec`; `count`: the limit is a text's or a list's number.
const known: Readonly<Record<string, Known>> = {
  required: ['required'],
  choice: ['choice'],
  email: ['email'],
  url: ['url'],
  minLength: ['textMin', 'min'],
  maxLength: ['textMax', 'max'],
  min: ['numberMin'],
  max: ['numberMax'],
  minItems: ['listMin', 'min'],
  maxItems: ['listMax', 'max'],
  unique: ['unique'],
  notFound: ['notFound'],
  type: ['invalid'],
  file: ['invalid'],
  readOnly: ['forbidden'],
};

function createViewTexts(adapter: I18nAdapter | undefined): ViewTexts {
  const locale = adapter?.currentLocale() ?? DEFAULT_LOCALE;

  const kit = (key: KitTextKey, params: Params = {}) => {
    const text = en[key] as (values: Params, locale: string) => string;

    return adapter?.translate(KIT_NAMESPACE, key, params, locale) ?? text(params, locale);
  };

  const problem = ({ code, params = {} }: Problem) => {
    const [key, count] = Object.hasOwn(known, code) ? known[code] ?? [] : [];

    return key === undefined
      ? adapter?.translate(null, code, params, locale) ?? code
      : kit(key, count === undefined ? params : { count: params[count] });
  };

  return {
    locale,
    kit,
    problem,
    error: (error) => {
      switch (error.kind) {
        case 'invalid':
          return error.problems[0] === undefined ? kit('invalid') : problem(error.problems[0]);

        case 'notPossible':
          return kit(error.code === 'inUse' ? 'removeRestricted' : 'actionNotPossible');

        // The app's mistake, of which its user can change nothing.
        case 'malformed':
          return kit('failed');

        default:
          return kit(error.kind);
      }
    },
  };
}

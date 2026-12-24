import type { ToastActionOf, ToastHandleOf, ToastOptionsOf, ToastSpecOf } from '../../wrappers/api/index.js';
import type { LitContent } from './content.js';

export type { ToastAction, ToastHandle, ToastOptions, ToastSpec };

/** The element's `ToastAction`, with a Lit label. */
type ToastAction = ToastActionOf<LitContent>;

/**
 * The element's `ToastOptions`, with Lit content; `title` and `icon`: `false` for none, as the
 * element's.
 */
type ToastOptions = ToastOptionsOf<LitContent>;

type ToastSpec = ToastSpecOf<LitContent>;

/** The element's `ToastHandle`; `set()` takes Lit content. */
type ToastHandle = ToastHandleOf<LitContent>;

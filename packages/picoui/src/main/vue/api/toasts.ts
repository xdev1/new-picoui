import type {
  ToastActionOf,
  ToastHandleOf,
  ToastOptionsOf,
  ToastSpecOf,
  ToastsControllerOf,
} from '../../wrappers/api/index.js';
import type { VueContent } from './content.js';

export type { ToastAction, ToastHandle, ToastOptions, ToastSpec, ToastsController };

/** The element's `ToastAction`, with a Vue label. */
type ToastAction = ToastActionOf<VueContent>;

/**
 * The element's `ToastOptions`, with Vue content; `title` and `icon`: `false` for none, as the
 * element's.
 */
type ToastOptions = ToastOptionsOf<VueContent>;

type ToastSpec = ToastSpecOf<VueContent>;

/** The element's `ToastHandle`; `set()` takes Vue content. */
type ToastHandle = ToastHandleOf<VueContent>;

/**
 * The toasts of the app's `AppRoot` (`useToasts()`): the element's controller, with Vue content.
 * Its stack is mounted in the `AppRoot`, so the toasts have its theme and texts; the `AppRoot` ends
 * it.
 */
type ToastsController = ToastsControllerOf<VueContent>;

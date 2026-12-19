import type { ReactNode } from 'react';

import type {
  ToastActionOf,
  ToastHandleOf,
  ToastOptionsOf,
  ToastSpecOf,
  ToastsControllerOf,
} from '../../wrappers/api/index.js';

export type { ToastAction, ToastContent, ToastHandle, ToastOptions, ToastSpec, ToastsController };

/**
 * What a toast shows in one of its places (the message, the title, the icon, an action's label):
 * anything React renders. A text is the toast's own; anything else is rendered by React inside the
 * toast, in the tree of the app's `AppRoot`.
 */
type ToastContent = ReactNode;

/** The element's `ToastAction`, with a React label. */
type ToastAction = ToastActionOf<ToastContent>;

/**
 * The element's `ToastOptions`, with React content; `title` and `icon`: `false` for none, as the
 * element's.
 */
type ToastOptions = ToastOptionsOf<ToastContent>;

type ToastSpec = ToastSpecOf<ToastContent>;

/** The element's `ToastHandle`; `set()` takes React content. */
type ToastHandle = ToastHandleOf<ToastContent>;

/**
 * The toasts of the app's `AppRoot` (`useToasts()`): the element's controller, with React content.
 * Its stack is mounted in the `AppRoot`, so the toasts have its theme and texts; the `AppRoot` ends
 * it.
 */
type ToastsController = ToastsControllerOf<ToastContent>;

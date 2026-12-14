import type { ReactNode } from 'react';

import type {
  ToastAction as ElementToastAction,
  ToastOptions as ElementToastOptions,
  ToastsController as ElementToastsController,
  ToastType,
} from '../../index.js';

export type { ToastAction, ToastContent, ToastHandle, ToastOptions, ToastSpec, ToastsController };

/**
 * What a toast shows in one of its places (the message, the title, the icon, an action's label): anything React
 * renders. A text is the toast's own; anything else is rendered by React inside the toast, in the tree of the app's
 * `AppRoot`.
 */
type ToastContent = ReactNode;

/** The element's `ToastAction`, with a React label. */
type ToastAction = Omit<ElementToastAction, 'label'> & { label: ToastContent };

/** The element's `ToastOptions`, with React content; `title` and `icon`: `false` for none, as the element's. */
type ToastOptions = Omit<ElementToastOptions, 'title' | 'icon' | 'message' | 'actions'> & {
  title?: ToastContent;
  icon?: ToastContent;
  message: ToastContent;
  actions?: ToastAction[];
};

type ToastSpec = ToastOptions | string;

/** The element's `ToastHandle`; `set()` takes React content. */
type ToastHandle = {
  dismiss(): void;
  /** Replaces the toast: an option left out goes back to its default. */
  set(descriptor: { type: ToastType } & ToastOptions): void;
};

/**
 * The toasts of the app's `AppRoot` (`useToasts()`): the element's controller, with React content. Its stack is
 * mounted in the `AppRoot`, so the toasts have its theme and texts; the `AppRoot` ends it.
 */
type ToastsController = Pick<ElementToastsController, 'dismissAll' | 'configure'> & {
  info(spec: ToastSpec): ToastHandle;
  success(spec: ToastSpec): ToastHandle;
  warn(spec: ToastSpec): ToastHandle;
  error(spec: ToastSpec): ToastHandle;
  loading(spec: ToastSpec): ToastHandle;
  promise<T>(
    promise: Promise<T>,
    messages: {
      loading: ToastSpec;
      success: ToastSpec | ((value: T) => ToastSpec);
      error: ToastSpec | ((error: unknown) => ToastSpec);
    },
  ): Promise<T>;
};

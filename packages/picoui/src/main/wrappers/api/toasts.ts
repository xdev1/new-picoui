import type {
  ToastAction as ElementToastAction,
  ToastOptions as ElementToastOptions,
  ToastsController as ElementToastsController,
  ToastType,
} from '../../index.js';

export type { ToastActionOf, ToastHandleOf, ToastOptionsOf, ToastSpecOf, ToastsControllerOf };

// The toasts' API with a framework's content `C` in place of DOM nodes, for its wrappers.

/** The element's `ToastAction`, with a label `C`. */
type ToastActionOf<C> = Omit<ElementToastAction, 'label'> & { label: C };

/** The element's `ToastOptions`, with content `C`; `title` and `icon`: `false` for none, as the element's. */
type ToastOptionsOf<C> = Omit<ElementToastOptions, 'title' | 'icon' | 'message' | 'actions'> & {
  title?: C;
  icon?: C;
  message: C;
  actions?: ToastActionOf<C>[];
};

type ToastSpecOf<C> = ToastOptionsOf<C> | string;

/** The element's `ToastHandle`; `set()` takes content `C`. */
type ToastHandleOf<C> = {
  dismiss(): void;
  /** Replaces the toast: an option left out goes back to its default. */
  set(descriptor: { type: ToastType } & ToastOptionsOf<C>): void;
};

/**
 * The toasts of the nearest `AppRoot` (`useToasts()`), with content `C` and its theme and texts. The toasts of
 * every `AppRoot` are in one stack, mounted in the outermost one; `configure()` and `dismissAll()` act on it.
 */
type ToastsControllerOf<C> = Pick<ElementToastsController, 'dismissAll' | 'configure'> & {
  info(spec: ToastSpecOf<C>): ToastHandleOf<C>;
  success(spec: ToastSpecOf<C>): ToastHandleOf<C>;
  warn(spec: ToastSpecOf<C>): ToastHandleOf<C>;
  error(spec: ToastSpecOf<C>): ToastHandleOf<C>;
  loading(spec: ToastSpecOf<C>): ToastHandleOf<C>;
  promise<T>(
    promise: Promise<T>,
    messages: {
      loading: ToastSpecOf<C>;
      success: ToastSpecOf<C> | ((value: T) => ToastSpecOf<C>);
      error: ToastSpecOf<C> | ((error: unknown) => ToastSpecOf<C>);
    },
  ): Promise<T>;
};

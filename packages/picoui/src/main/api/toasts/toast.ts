export type {
  ToastAction,
  ToastAppearance,
  ToastContent,
  ToastHandle,
  ToastOptions,
  ToastOverflow,
  ToastPlacement,
  ToastSize,
  ToastSpec,
  ToastsController,
  ToastsControllerConfig,
  ToastType,
};

/**
 * What a toast shows in one of its places (the message, the title, the icon, an action's label): a
 * text, or a DOM node of the app.
 */
type ToastContent = string | Node;

/**
 * How a toast's card looks: `light` the theme's card, `dark` a dark card, `solid` filled with the
 * type's color.
 */
type ToastAppearance = 'light' | 'dark' | 'solid';

type ToastType = 'info' | 'success' | 'warn' | 'error' | 'loading';

interface ToastAction {
  label: ToastContent;
  /**
   * Closes the toast, unless it returns `false` (or a promise of `false`) or the promise rejects.
   */
  onClick?: () => void | boolean | Promise<void | boolean>;
}

interface ToastOptions {
  /** Left out: the type's word when `autoTitles` covers the type, else none; `false`: none. */
  title?: ToastContent | false;
  /** Left out: the type's icon when `autoIcons` covers the type, else none; `false`: none. */
  icon?: ToastContent | false;
  message: ToastContent;
  /**
   * Milliseconds until the toast closes itself; `Infinity`: it stays. Left out: the type's default.
   */
  duration?: number;
  actions?: ToastAction[];
  dismissible?: boolean;
}

type ToastSpec = ToastOptions | string;

interface ToastHandle {
  dismiss(): void;
  /** Replaces the toast: an option left out goes back to its default. */
  set(descriptor: { type: ToastType } & ToastOptions): void;
}

/**
 * The toasts of an app or a part of it: `const toasts = new ToastsController(this)`. Its stack
 * is mounted in the `<ui-app-root>` `host` is in (looked up with the first toast, across shadow
 * roots), so the toasts have that provider's theme and texts; without a `host` (or one in no
 * provider) in the page's provider (the first in the document that is in no other and is shown),
 * else in `document.body`. The stack is `position: fixed`: an ancestor with `transform`,
 * `filter` or `contain` makes it position against that ancestor instead of the viewport.
 */
declare class ToastsController {
  constructor(host?: Element);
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
  /** Closes every toast. */
  dismissAll(): void;
  /** Replaces the config: a field left out goes back to its default. */
  configure(config: ToastsControllerConfig): void;
  /** Closes every toast and removes the stack: the controller is not used again. */
  destroy(): void;
}

type ToastPlacement =
  | 'top-start'
  | 'top-center'
  | 'top-end'
  | 'bottom-start'
  | 'bottom-center'
  | 'bottom-end';

type ToastOverflow = 'evict' | 'queue';

type ToastSize = 'small' | 'medium' | 'large';

interface ToastsControllerConfig {
  size?: ToastSize;
  autoTitles?: boolean | ToastType[];
  autoIcons?: boolean | ToastType[];
  /**
   * The most toasts on screen; more wait or push out the oldest (`overflow`). Left out or
   * `Infinity`: no limit. Below `1`: a `RangeError`.
   */
  maxVisible?: number;
  overflow?: ToastOverflow;
  placement?: ToastPlacement;
  stacked?: boolean;
  appearance?: ToastAppearance | Partial<Record<ToastType, ToastAppearance>>;
}

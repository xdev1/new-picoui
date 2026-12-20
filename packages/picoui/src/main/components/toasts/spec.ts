import type { ToastAppearance, ToastContent, ToastType } from '../../api/toasts/toast.js';
import type { ProviderHandle } from '../shared/ui-context.js';

export type { ToastsOfProviders, ToastView, WithToastProvider };
export { dismissProvider, toastProvider };

// A toast's options may name the provider it belongs to (internal: a framework's `AppRoot` does, for the toasts of
// the components inside it): the toast has that provider's theme and texts, wherever its stack is mounted.
const toastProvider = Symbol('toastProvider');

type WithToastProvider = { [toastProvider]?: ProviderHandle };

// A toasts controller's method that dismisses the toasts of one provider (internal: that `AppRoot` goes).
const dismissProvider = Symbol('dismissProvider');

type ToastsOfProviders = { [dismissProvider](provider: ProviderHandle): void };

// One toast as the controller hands it to the renderer (internal): plain values and the app's content.
interface ToastView {
  id: number;
  // The look of its provider: the stylesheet it has in its stack.
  look: string;
  // The provider it belongs to; none: the one its stack is in.
  provider: ProviderHandle | undefined;
  type: ToastType;
  duration: number;
  dismissLabel: string;
  iconMode: 'custom' | 'default' | 'none';
  icon: ToastContent | null;
  /** A visually hidden text before the message for screen readers (`"Error: "`); `null` when the title says it. */
  severityLabel: string | null;
  title: ToastContent | null;
  message: ToastContent;
  actions: { label: ToastContent }[];
  dismissible: boolean;
  appearance: ToastAppearance;
}

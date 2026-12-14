import type { ToastAppearance, ToastContent, ToastType } from '../../api/toasts/toast.js';

export type { ToastView };

// One toast as the controller hands it to the renderer (internal): plain values and the app's content.
interface ToastView {
  id: number;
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

import type { AriaAttributes, CSSProperties, ReactNode, Ref } from 'react';

import type {
  FileItem,
  FileUploadDensity,
  FileUploadDropzonePosition,
  FileUploadElement,
  UploadFunction,
} from '../api/base.js';
import type { I18nAdapter } from '../api/i18n.js';
import type { FileUploadTheme } from '../api/theme.js';

export type { FieldBinding, FileUploadComponentConfig, FileUploadProps };

/** The config of `createFileUploadComponent()`: the same for every element of the component. */
type FileUploadComponentConfig = {
  /** The look; the design language's by default. */
  theme?: FileUploadTheme;
  /** CSS after the element's own, in its shadow root. */
  styles?: string;
  /** The locale and the texts, called on every render (e.g. from a React context); English without it. */
  useI18n?: () => I18nAdapter;
};

/**
 * A field's binding to a field of the app's form (its form engine's): `<FileUpload bind={…} />`. The same type as
 * `FieldBinding` of `@local/picoui` (a copy: TypeScript compares it by its shape, so one engine's bindings fit both).
 * The upload uses its name, label, `required`, error, the blur, and reports the results of the uploaded files by
 * `onChange`; its `value` is not read (the files cannot be made from it), and the limits do not apply.
 */
type FieldBinding<V> = {
  value: V;
  onChange: (value: V) => void;
  onBlur?: () => void;
  /** The name in the form's data. */
  name?: string;
  /** The field's label (e.g. translated by the form engine). */
  label?: string;
  /** The form's message for the field, shown at once (the element's `error`); `''` or none: no error. */
  error?: string;
  required?: boolean;
  /** A number field's limits. */
  min?: number;
  max?: number;
  /** A text field's limits. */
  minLength?: number;
  maxLength?: number;
};

/**
 * The props of the React component: the element's properties (uncontrolled), its slots as `ReactNode`s, `onChange`
 * with the list, and `ref` to the element.
 */
type FileUploadProps = AriaAttributes & {
  [key: `data-${string}`]: string | undefined;
  upload?: UploadFunction;
  accept?: string;
  maxFiles?: number;
  maxFileSize?: number;
  maxParallel?: number;
  multiple?: boolean;
  manualUpload?: boolean;
  previews?: boolean;
  removeDone?: boolean;
  density?: FileUploadDensity;
  dropzonePosition?: FileUploadDropzonePosition;
  disabled?: boolean;
  name?: string;
  required?: boolean;
  lang?: string;
  id?: string;
  className?: string;
  style?: CSSProperties;
  /** The text of the drop area (the slot `prompt`). */
  prompt?: ReactNode;
  /** The icon of the drop area (the slot `icon`). */
  icon?: ReactNode;
  /** The hints in the drop area (the slot `limits`). */
  limits?: ReactNode;
  /** The element's own label (the slot `label`). */
  label?: ReactNode;
  /** An error text below it (the slot `error`). */
  error?: ReactNode;
  /** The list changed: the element's `change`, with its `items`. */
  onChange?: (items: readonly FileItem[]) => void;
  /** The element. */
  ref?: Ref<FileUploadElement>;
  /**
   * A field of the app's form: its name, label, `required` and error beneath the props given (a prop wins), its
   * `onChange` with the results of the uploaded files (before the prop's `onChange`), its `onBlur` when the focus
   * leaves the element.
   */
  bind?: FieldBinding<readonly string[]>;
};

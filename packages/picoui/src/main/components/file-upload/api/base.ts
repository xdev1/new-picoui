import type { I18nAdapter } from './i18n.js';
import type { FileUploadTheme } from './theme.js';

export type {
  FileItem,
  FileRejection,
  FileStatus,
  FileUploadClass,
  FileUploadClassConfig,
  FileUploadDensity,
  FileUploadDropzonePosition,
  FileUploadElement,
  UploadFunction,
  UploadParams,
};

/** The config of `createFileUploadClass()`: the same for every element of the class. */
type FileUploadClassConfig = {
  /** The look; the design language's by default (`createFileUploadTheme()` of `/themes`). */
  theme?: FileUploadTheme;
  /** CSS after the element's own, in its shadow root. */
  styles?: string;
  /** The locale and the texts; en-US and English without one. */
  i18n?: I18nAdapter;
};

/** An element class made by `createFileUploadClass()`, to register under a tag of the app's choice. */
type FileUploadClass = {
  new(): FileUploadElement;
  readonly prototype: FileUploadElement;
};

/** Where the dropzone (the line with "Browse") is: below the list (the default) or above it. */
type FileUploadDropzonePosition = 'top' | 'bottom';

/** The vertical room of the list's rows. */
type FileUploadDensity = 'compact' | 'normal' | 'comfortable';

/** The file upload element: its properties (most also as attributes) and its form field methods. */
type FileUploadElement = HTMLElement & {
  /** Uploads one file; files wait as queued while it is null. */
  upload: UploadFunction | null;
  /** Allowed types, like a file input's: '.pdf, image/*'; '' allows all. */
  accept: string;
  /** At most this many files in the list (rejected ones do not count); Infinity by default. */
  maxFiles: number;
  /** At most this many bytes per file; Infinity by default. */
  maxFileSize: number;
  /** Uploads at a time, at least 1; 3 by default. */
  maxParallel: number;
  /** Several files; else a new file replaces the current one. */
  multiple: boolean;
  /** Files wait as ready until the user starts them. */
  manualUpload: boolean;
  /** Thumbnails of images. */
  previews: boolean;
  /** Uploaded files leave the list by themselves after a moment (e.g. when the app shows them elsewhere). */
  removeDone: boolean;
  /** The vertical room of the rows; 'normal' by default. */
  density: FileUploadDensity;
  /** The dropzone below the list ('bottom', the default) or above it ('top'). */
  dropzonePosition: FileUploadDropzonePosition;
  /** Nothing can be added or changed. */
  disabled: boolean;
  /** The form field's name; '' submits nothing. */
  name: string;
  /** Invalid until a file is done. */
  required: boolean;
  /** Our own label above the element; '' shows none. */
  label: string;
  /** An error text below the element; '' shows none. */
  error: string;
  /** The list, a new array on every change. */
  readonly items: readonly FileItem[];
  /** The form the element belongs to. */
  readonly form: HTMLFormElement | null;
  /** The <label>s of the element. */
  readonly labels: NodeList;
  /** Like <input>'s. */
  readonly validity: ValidityState;
  /** Why it is invalid; '' when valid. */
  readonly validationMessage: string;
  /** False while disabled. */
  readonly willValidate: boolean;
  /** Like <input>'s. */
  checkValidity: () => boolean;
  /** Like <input>'s, the message shown as the error. */
  reportValidity: () => boolean;
  /** Like <input>'s; '' clears it. */
  setCustomValidity: (message: string) => void;
};

/** What `upload` gets for one file: the file, a signal that aborts it, and a callback for its progress (0 to 1). */
type UploadParams = {
  file: File;
  signal: AbortSignal;
  onProgress: (fraction: number) => void;
};

/**
 * Uploads one file; its result (e.g. the server's id of the file) becomes the item's `result` and the form value. A
 * rejected promise marks the file as failed.
 */
type UploadFunction = (params: UploadParams) => Promise<string | void>;

/**
 * Where a file is: `ready` (waits for the user, with `manualUpload`), `queued`, `uploading`, `done`, `error`,
 * `aborted`, `rejected`.
 */
type FileStatus = 'ready' | 'queued' | 'uploading' | 'done' | 'error' | 'aborted' | 'rejected';

/** Why a file was not taken: its type, its size, or one file too many. */
type FileRejection = 'type' | 'size' | 'count';

/** A file in the list (`items`). */
type FileItem = {
  /** Unique within the list. */
  id: string;
  file: File;
  status: FileStatus;
  /** From 0 to 1. */
  progress: number;
  /** Why it was rejected (`status: 'rejected'`). */
  rejection?: FileRejection;
  /** What `upload` threw (`status: 'error'`). */
  error?: unknown;
  /** What `upload` returned (`status: 'done'`). */
  result?: string;
};

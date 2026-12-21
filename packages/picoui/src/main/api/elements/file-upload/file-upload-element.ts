import type { FormAssociatedElement } from '../../common/form-associated-element.js';

export type {
  FileItem,
  FileRejection,
  FileStatus,
  FileUploadDensity,
  FileUploadDropzonePosition,
  FileUploadElement,
  UploadFunction,
  UploadParams,
};

/**
 * A file upload: a drop area, the list of files with their progress, and their uploads. A form
 * field.
 *
 * @tagname ui-file-upload
 * @slot icon - The icon of the drop area.
 * @slot prompt - The text of the drop area, before "Browse".
 * @slot limits - The hints in the drop area (the allowed types, sizes, count).
 * @slot label - Its own label above it; the `label` attribute by default.
 * @slot error - An error text below it; the `error` attribute by default.
 * @csspart label - Its own label.
 * @csspart error - The error text below the frame.
 * @csspart root - The frame around the drop area and the list.
 * @csspart dropzone - The drop area with its icon, text and "Browse".
 * @csspart browse-button - The "Browse" button.
 * @csspart limits - The hints in the drop area.
 * @csspart upload-all-button - "Upload all" (with `manual-upload`).
 * @csspart clear-button - "Clear": empties the list (running uploads are aborted).
 * @csspart list - The list of files.
 * @csspart row - A file's row; also `row-<status>`, e.g. `row-error`.
 * @csspart thumbnail - The preview of an image, or the status icon.
 * @csspart name - The file's name.
 * @csspart size - The file's size.
 * @csspart progress - The progress bar.
 * @csspart status - The status text.
 * @csspart actions - The row's buttons.
 * @csspart action-button - A button of a row (upload, stop, retry, remove).
 * @csspart tooltip - The tooltip of the buttons.
 * @fires {Event} change - The list changed (a file added or removed, its progress or status); read
 *   `items`. Bubbles, like `<input>`'s.
 */
declare class FileUploadElement extends FormAssociatedElement {
  /**
   * Uploads one file; files wait as queued while it is `null`.
   *
   * @default null
   */
  upload: UploadFunction | null;

  /**
   * The allowed types, like a file input's: `.pdf, image/*`; `''` allows all.
   *
   * @default ''
   * @attr accept
   * @reflect
   */
  accept: string;

  /**
   * At most this many files in the list (rejected ones do not count); `Infinity`: no limit.
   *
   * @default Infinity
   * @attr max-files
   * @reflect
   */
  maxFiles: number;

  /**
   * At most this many bytes per file; `Infinity`: no limit.
   *
   * @default Infinity
   * @attr max-file-size
   * @reflect
   */
  maxFileSize: number;

  /**
   * How many uploads run at a time, at least 1.
   *
   * @default 3
   * @attr max-parallel
   * @reflect
   */
  maxParallel: number;

  /**
   * Several files; without it a new file replaces the current one.
   *
   * @default false
   * @attr multiple
   * @reflect
   */
  multiple: boolean;

  /**
   * Files wait as ready until the user starts them.
   *
   * @default false
   * @attr manual-upload
   * @reflect
   */
  manualUpload: boolean;

  /**
   * Thumbnails of images, which open large.
   *
   * @default false
   * @attr previews
   * @reflect
   */
  previews: boolean;

  /**
   * Uploaded files leave the list by themselves after a moment (the app shows them elsewhere).
   *
   * @default false
   * @attr remove-done
   * @reflect
   */
  removeDone: boolean;

  /**
   * The vertical room of the rows and the drop line.
   *
   * @default 'normal'
   * @attr density
   * @reflect
   */
  density: FileUploadDensity;

  /**
   * The drop line below the list or above it.
   *
   * @default 'bottom'
   * @attr dropzone-position
   * @reflect
   */
  dropzonePosition: FileUploadDropzonePosition;

  /**
   * The name of the results in the form's data; `''` submits nothing.
   *
   * @default ''
   * @attr name
   * @reflect
   */
  name: string;

  /**
   * Its own label above it; none when empty.
   *
   * @default ''
   * @attr label
   * @reflect
   */
  label: string;

  /**
   * An error of the app's form, shown below it at once; none when empty. Its first error: it makes
   * it invalid.
   *
   * @default ''
   * @attr error
   * @reflect
   */
  error: string;

  /**
   * Invalid until a file is uploaded.
   *
   * @default false
   * @attr required
   * @reflect
   */
  required: boolean;

  /**
   * Whether it is off: nothing can be added or changed, not submitted, not validated.
   *
   * @default false
   * @attr disabled
   * @reflect
   */
  disabled: boolean;

  /** The list of files, a new array on every change (read only). */
  readonly items: readonly FileItem[];

  /** An error of the app (e.g. the server's), shown before the field's own; `''` removes it. */
  setCustomValidity(message: string): void;
}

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

/** Why a file was not taken: its type, its size, or one file too many. */
type FileRejection = 'type' | 'size' | 'count';

/**
 * Where a file is: `ready` (waits for the user, with `manualUpload`), `queued`, `uploading`,
 * `done`, `error`, `aborted`, `rejected`.
 */
type FileStatus = 'ready' | 'queued' | 'uploading' | 'done' | 'error' | 'aborted' | 'rejected';

/** The vertical room of the list's rows. */
type FileUploadDensity = 'compact' | 'normal' | 'comfortable';

/** Where the dropzone (the line with "Browse") is: below the list (the default) or above it. */
type FileUploadDropzonePosition = 'top' | 'bottom';

/**
 * Uploads one file; its result (e.g. the server's id of the file) becomes the item's `result` and
 * the form value. A rejected promise marks the file as failed.
 */
type UploadFunction = (params: UploadParams) => Promise<string | void>;

/**
 * What `upload` gets for one file: the file, a signal that aborts it, and a callback for its
 * progress (0 to 1).
 */
type UploadParams = {
  file: File;
  signal: AbortSignal;
  onProgress: (fraction: number) => void;
};

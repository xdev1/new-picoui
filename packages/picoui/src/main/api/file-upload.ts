export type {
  FileItem,
  FileRejection,
  FileStatus,
  FileUploadDensity,
  FileUploadDropzonePosition,
  UploadFunction,
  UploadParams,
};

/** Where the dropzone (the line with "Browse") is: below the list (the default) or above it. */
type FileUploadDropzonePosition = 'top' | 'bottom';

/** The vertical room of the list's rows. */
type FileUploadDensity = 'compact' | 'normal' | 'comfortable';

/**
 * What `upload` gets for one file: the file, a signal that aborts it, and a callback for its
 * progress (0 to 1).
 */
type UploadParams = {
  file: File;
  signal: AbortSignal;
  onProgress: (fraction: number) => void;
};

/**
 * Uploads one file; its result (e.g. the server's id of the file) becomes the item's `result` and
 * the form value. A rejected promise marks the file as failed.
 */
type UploadFunction = (params: UploadParams) => Promise<string | void>;

/**
 * Where a file is: `ready` (waits for the user, with `manualUpload`), `queued`, `uploading`,
 * `done`, `error`, `aborted`, `rejected`.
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

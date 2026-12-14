export type { UploadedFile, UploadMode, UploadPosition, UploadService, UploadServiceParams };

/** When the upload manager adds the uploaded files: at once, or after a confirmation (see `uploadMode`). */
type UploadMode = 'direct' | 'staged';

/** Where the upload manager's upload is: below the table, or in a drawer (see `uploadPosition`). */
type UploadPosition = 'inline' | 'drawer';

/** A file, in its current version. */
type UploadedFile = {
  /** The file name, unique in its place. */
  name: string;
  /** In bytes. */
  size: number;
  /** Who uploaded it, as it is shown (a name). */
  author?: string;
  /** When it was uploaded. */
  date: Date;
  /** Where to download it. */
  url: string;
};

/** What `upload` gets: the file, a signal that aborts it, and a callback for its progress (0 to 1). */
type UploadServiceParams = {
  file: File;
  signal: AbortSignal;
  onProgress: (fraction: number) => void;
};

/** The files of one place: the app's server, a wiki's REST API, a made-up one. */
type UploadService = {
  /** All files. */
  list: (signal: AbortSignal) => Promise<readonly UploadedFile[]>;
  /**
   * Adds a file (one with the name of a file replaces it, or becomes its next version). Staged (`uploadMode`): only
   * stores it, until `commit`; it resolves the staged file's id (without one, the file's name).
   */
  upload: (params: UploadServiceParams) => Promise<string | void>;
  /** Staged only: adds the staged files (their ids of `upload`). A refusal throws, its message shown. */
  commit?: (ids: readonly string[]) => Promise<void>;
  /** Staged only: forgets the staged files that are not added (discarded, or the element left the page). */
  discard?: (ids: readonly string[]) => Promise<void>;
  /** Deletes a file. */
  delete: (name: string) => Promise<void>;
  /**
   * Renames a file; without it, no "Rename". A refusal (e.g. the name is taken) throws, its message shown in the
   * dialog.
   */
  rename?: (name: string, newName: string) => Promise<void>;
};

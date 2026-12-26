import type { IconContent } from '../../common/icon.js';

export type {
  FilePickerColumn,
  FilePickerColumnId,
  FilePickerElement,
  FilePickerEntry,
  FilePickerEntryKind,
  FilePickerFilter,
  FilePickerFolder,
  FilePickerFolderRequest,
  FilePickerListRequest,
  FilePickerLocation,
  FilePickerMode,
  FilePickerPlace,
  FilePickerSearchRequest,
  FilePickerSelectDetail,
  FilePickerService,
  FilePickerUploadRequest,
  FilePickerView,
};

/**
 * A file picker: a modal dialog like a desktop's, in which the user moves through the places and
 * folders of the app's storage and chooses files or folders, or uploads new files, which are then
 * chosen too. At its side the places, on top Back, Forward and Up, the path, the search and the
 * views, in the middle the entries as details, a list or icons, below them the type filter, and at
 * its end an optional preview. It has no box of its own: the app gives the `service` that lists the
 * entries and opens it by `open`.
 *
 * @tagname ui-file-picker
 * @csspart places - The places at the side.
 * @csspart toolbar - The line of Back, Forward, Up, the path, the search and the views.
 * @csspart entries - The entries.
 * @csspart entry - An entry.
 * @csspart preview - The pane of the preview.
 * @fires {CustomEvent<FilePickerSelectDetail>} select - The user confirmed what is chosen
 *   (`detail.entries`, and `detail.location`: where the picker was); it is closed already. Not
 *   bubbling.
 * @fires {Event} toggle - It opened or closed, by the user or the app; `open` says which. A close
 *   without a `select` before is a cancel.
 */
declare class FilePickerElement extends HTMLElement {
  /**
   * Whether the dialog is shown; the app sets it to open the picker. A choice, Cancel and Escape
   * close it.
   *
   * @default false
   * @attr open
   * @reflect
   */
  open: boolean;

  /**
   * The dialog's heading; `''`: "Choose a file", "Choose files" or "Choose a folder" in the
   * provider's language.
   *
   * @default ''
   * @attr heading
   * @reflect
   */
  heading: string;

  /**
   * Whether the user may choose several entries, also of several folders.
   *
   * @default false
   * @attr multiple
   * @reflect
   */
  multiple: boolean;

  /**
   * What may be chosen: files, folders (the folder shown too, with nothing chosen in it), or both.
   *
   * @default 'files'
   * @attr mode
   * @reflect
   */
  mode: FilePickerMode;

  /**
   * How the entries are shown; the user's choice among `views` sets it.
   *
   * @default 'details'
   * @attr view
   * @reflect
   */
  view: FilePickerView;

  /**
   * The views the user may switch between, in the buttons' order; one: no buttons.
   *
   * @default ["details","list","icons"]
   */
  views: readonly FilePickerView[];

  /**
   * The columns of the details after the name: the picker's own by their id, and the app's.
   *
   * @default ["type","size","date"]
   */
  columns: readonly (FilePickerColumnId | FilePickerColumn)[];

  /**
   * The choices of the type filter, the first one chosen at the start; one: no select; none: all
   * files.
   *
   * @default []
   */
  filters: readonly FilePickerFilter[];

  /**
   * The places at the side; none: no side, and the service's place is `''`.
   *
   * @default []
   */
  places: readonly FilePickerPlace[];

  /**
   * The id of the place the picker opens with; `''`: the first one.
   *
   * @default ''
   * @attr place
   * @reflect
   */
  place: string;

  /**
   * Whether a pane at the end shows the entry with the focus: its picture, its name and its
   * columns.
   *
   * @default false
   * @attr preview
   * @reflect
   */
  preview: boolean;

  /**
   * The app's storage as functions; `null`: nothing to choose.
   *
   * @default null
   */
  service: FilePickerService | null;
}

/** What an entry is: a file, or a folder the user opens. */
type FilePickerEntryKind = 'file' | 'folder';

/** A file or a folder of a place. */
type FilePickerEntry = {
  /** Unique among the service's entries. */
  id: string;
  kind: FilePickerEntryKind;
  /** The name, as it is shown, sorted and searched. */
  name: string;
  /** In bytes. */
  size?: number;
  /** When it was changed last. */
  date?: Date;
  /**
   * Its type as it is shown ("Invoice"); without it, a file's extension in capitals, "Folder" for a
   * folder.
   */
  type?: string;
  /** A file's media type (`image/png`), for the type filters; without it, told by its extension. */
  mediaType?: string;
  /** The address of a picture of it, shown in place of its icon. */
  thumbnail?: string;
};

/** A folder on the way from a place to what is shown. */
type FilePickerFolder = {
  id: string;
  name: string;
};

/**
 * A place at the picker's side: a root of the app's storage ("Documents"), or a view over it
 * ("Recent", "Shared
 * with me"). What is in it is what the service lists for its `id`.
 */
type FilePickerPlace = {
  id: string;
  label: string;
  /** Before the label. */
  icon?: IconContent;
  /** The heading it is under; the places without one come first. */
  section?: string;
};

/** A choice of the type filter: the files shown, and the files that can be uploaded. */
type FilePickerFilter = {
  /** As it is shown: "Images". */
  label: string;
  /** Like a file input's `accept`: `.pdf, image/*`; `''`: all files. */
  accept: string;
};

/** A column of the details that the picker has itself. */
type FilePickerColumnId = 'type' | 'size' | 'date';

/** A column of the app's own in the details, after the name. */
type FilePickerColumn = {
  id: string;
  /** Its header. */
  label: string;
  /** An entry's text in it. */
  value: (entry: FilePickerEntry) => string;
  /** What the column is sorted by; without it, by its texts. */
  sortValue?: (entry: FilePickerEntry) => string | number;
  /** `'end'` for numbers. */
  align?: 'start' | 'end';
};

/** How the entries are shown: a table, a plain list of names, or tiles with large pictures. */
type FilePickerView = 'details' | 'list' | 'icons';

/** What the user may choose. */
type FilePickerMode = 'files' | 'folders' | 'both';

/** Where the picker is: a place, and the folders opened in it. */
type FilePickerLocation = {
  /** The place's id; `''` for a picker without places. */
  place: string;
  /** The id of the folder shown; `null`: the place itself. */
  folder: string | null;
  /** The folders from the place to that folder, which is the last one. */
  path: readonly FilePickerFolder[];
};

/** What `list` gets: where, and a signal that aborts the request. */
type FilePickerListRequest = FilePickerLocation & {
  signal: AbortSignal;
};

/** What `search` gets: where, the typed text, and a signal that aborts the request. */
type FilePickerSearchRequest = FilePickerLocation & {
  query: string;
  signal: AbortSignal;
};

/**
 * What `upload` gets: where, the file, a signal that aborts it, and a callback for its progress (0
 * to 1).
 */
type FilePickerUploadRequest = FilePickerLocation & {
  file: File;
  signal: AbortSignal;
  onProgress: (fraction: number) => void;
};

/** What `createFolder` gets: where, and the new folder's name. */
type FilePickerFolderRequest = FilePickerLocation & {
  name: string;
};

/**
 * The app's storage as functions: its server, a made-up one. What is left out, the picker does not
 * offer.
 */
type FilePickerService = {
  /** The folders and files of a place or of a folder in it. The picker sorts them itself. */
  list: (request: FilePickerListRequest) => Promise<readonly FilePickerEntry[]>;
  /**
   * What fits a typed text, in the folder shown and below it. Without it, the picker searches the
   * names of the
   * entries shown.
   */
  search?: (request: FilePickerSearchRequest) => Promise<readonly FilePickerEntry[]>;
  /**
   * Stores a file of the user's computer in the folder shown, and resolves its id. Without it, no
   * upload.
   */
  upload?: (request: FilePickerUploadRequest) => Promise<string>;
  /**
   * Makes a folder in the folder shown, and resolves its id. A refusal (the name is taken) throws,
   * its message
   * shown. Without it, no "New folder".
   */
  createFolder?: (request: FilePickerFolderRequest) => Promise<string>;
};

/** The detail of the picker's `select` event. */
type FilePickerSelectDetail = {
  /** What the user chose; one entry without `multiple`. */
  entries: readonly FilePickerEntry[];
  /** Where the picker was then. */
  location: FilePickerLocation;
};

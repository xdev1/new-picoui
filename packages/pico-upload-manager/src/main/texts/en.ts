export { en, NAMESPACE };

// The namespace of this package's texts in an `I18nAdapter`.
const NAMESPACE = 'uiUploadManager';

const number = (value: number, locale: string) => new Intl.NumberFormat(locale).format(value);

const files = (count: number, locale: string) => (count === 1 ? 'one file' : `${number(count, locale)} files`);

// The master of the translations in `locales/`.
const en = {
  // `error` comes as the error's message.
  columnName: (_params: null) => 'Name',
  columnType: (_params: null) => 'Type',
  columnSize: (_params: null) => 'Size',
  columnDate: (_params: null) => 'Uploaded',
  columnAuthor: (_params: null) => 'Uploaded by',
  sizeSmall: (_params: null) => 'Small (< 100 kB)',
  sizeMedium: (_params: null) => 'Medium (100 kB – 1 MB)',
  sizeLarge: (_params: null) => 'Large (≥ 1 MB)',
  empty: (_params: null) => 'No files',
  download: (_params: null) => 'Download',
  downloadSelectedFile: (_params: null) => 'Selected file',
  downloadSelectedFileGz: (_params: null) => 'Selected file as GZ',
  downloadSelected: ({ count, format }: { count: number; format: string }) =>
    `Selected ${count === 1 ? 'file' : 'files'} as ${format}`,
  downloadAll: ({ format }: { format: string }) => `All files as ${format}`,
  downloadFailed: ({ error }: { error: string }) => `Could not download: ${error}`,
  packing: ({ count, format }: { count: number; format: string }, locale: string) =>
    `Packing ${files(count, locale)} as ${format}…`,
  packed: ({ count, format }: { count: number; format: string }, locale: string) =>
    `Packed ${files(count, locale)} as ${format}`,
  upload: (_params: null) => 'Upload',
  uploadTitle: (_params: null) => 'Upload files',
  uploadFailed: ({ name, error }: { name: string; error: string }) => `Could not upload "${name}": ${error}`,
  close: (_params: null) => 'Close',
  apply: (_params: null) => 'Apply',
  addFiles: ({ count }: { count: number }, locale: string) => `Add ${files(count, locale)}`,
  discardFiles: (_params: null) => 'Discard',
  stagedPending: (_params: null) => 'Wait until every file is uploaded, or remove the failed ones.',
  added: ({ count }: { count: number }, locale: string) => `Added ${files(count, locale)}`,
  addFailed: ({ error }: { error: string }) => `Could not add the files: ${error}`,
  rename: (_params: null) => 'Rename',
  renameTitle: (_params: null) => 'Rename file',
  renameName: (_params: null) => 'Name',
  renameEmpty: (_params: null) => 'Please enter a name.',
  renamed: ({ name }: { name: string }) => `"${name}" renamed`,
  delete: (_params: null) => 'Delete',
  deleteOne: (_params: null) => 'Delete file',
  deleteTitle: ({ count }: { count: number }) => (count === 1 ? 'Delete file' : 'Delete files'),
  deleteQuestion: ({ name }: { name: string }) => `Delete "${name}"? This cannot be undone.`,
  deleteQuestionMany: ({ count }: { count: number }, locale: string) =>
    `Delete these ${number(count, locale)} files? This cannot be undone.`,
  deleted: ({ count }: { count: number }, locale: string) => `Deleted ${files(count, locale)}`,
  deleteFailed: ({ error }: { error: string }) => `Could not delete: ${error}`,
};

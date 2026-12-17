export { EN };

const number = (value: number, locale: string) => new Intl.NumberFormat(locale).format(value);

const files = (count: number, locale: string) => (count === 1 ? 'one file' : `${number(count, locale)} files`);

const EN = {
  // The upload manager. `error` comes as the error's message.
  uploadManagerColumnName: (_params: null) => 'Name',
  uploadManagerColumnType: (_params: null) => 'Type',
  uploadManagerColumnSize: (_params: null) => 'Size',
  uploadManagerColumnDate: (_params: null) => 'Uploaded',
  uploadManagerColumnAuthor: (_params: null) => 'Uploaded by',
  uploadManagerSizeSmall: (_params: null) => 'Small (< 100 kB)',
  uploadManagerSizeMedium: (_params: null) => 'Medium (100 kB – 1 MB)',
  uploadManagerSizeLarge: (_params: null) => 'Large (≥ 1 MB)',
  uploadManagerEmpty: (_params: null) => 'No files',
  uploadManagerDownload: (_params: null) => 'Download',
  uploadManagerDownloadSelectedFile: (_params: null) => 'Selected file',
  uploadManagerDownloadSelectedFileGz: (_params: null) => 'Selected file as GZ',
  uploadManagerDownloadSelected: ({ count, format }: { count: number; format: string }) =>
    `Selected ${count === 1 ? 'file' : 'files'} as ${format}`,
  uploadManagerDownloadAll: ({ format }: { format: string }) => `All files as ${format}`,
  uploadManagerDownloadFailed: ({ error }: { error: string }) => `Could not download: ${error}`,
  uploadManagerPacking: ({ count, format }: { count: number; format: string }, locale: string) =>
    `Packing ${files(count, locale)} as ${format}…`,
  uploadManagerPacked: ({ count, format }: { count: number; format: string }, locale: string) =>
    `Packed ${files(count, locale)} as ${format}`,
  uploadManagerUpload: (_params: null) => 'Upload',
  uploadManagerUploadTitle: (_params: null) => 'Upload files',
  uploadManagerUploadFailed: ({ name, error }: { name: string; error: string }) =>
    `Could not upload "${name}": ${error}`,
  uploadManagerClose: (_params: null) => 'Close',
  uploadManagerApply: (_params: null) => 'Apply',
  uploadManagerAddFiles: ({ count }: { count: number }, locale: string) => `Add ${files(count, locale)}`,
  uploadManagerDiscardFiles: (_params: null) => 'Discard',
  uploadManagerStagedPending: (_params: null) => 'Wait until every file is uploaded, or remove the failed ones.',
  uploadManagerAdded: ({ count }: { count: number }, locale: string) => `Added ${files(count, locale)}`,
  uploadManagerAddFailed: ({ error }: { error: string }) => `Could not add the files: ${error}`,
  uploadManagerRename: (_params: null) => 'Rename',
  uploadManagerRenameTitle: (_params: null) => 'Rename file',
  uploadManagerRenameName: (_params: null) => 'Name',
  uploadManagerRenameEmpty: (_params: null) => 'Please enter a name.',
  uploadManagerRenamed: ({ name }: { name: string }) => `"${name}" renamed`,
  uploadManagerDelete: (_params: null) => 'Delete',
  uploadManagerDeleteOne: (_params: null) => 'Delete file',
  uploadManagerDeleteTitle: ({ count }: { count: number }) => (count === 1 ? 'Delete file' : 'Delete files'),
  uploadManagerDeleteQuestion: ({ name }: { name: string }) => `Delete "${name}"? This cannot be undone.`,
  uploadManagerDeleteQuestionMany: ({ count }: { count: number }, locale: string) =>
    `Delete these ${number(count, locale)} files? This cannot be undone.`,
  uploadManagerDeleted: ({ count }: { count: number }, locale: string) => `Deleted ${files(count, locale)}`,
  uploadManagerDeleteFailed: ({ error }: { error: string }) => `Could not delete: ${error}`,
};

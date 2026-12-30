export { en };

// The kit's English texts (the namespace `appKit`), as functions of their values and the locale: its default where the
// app's adapter has no translation, and the master of its translations. Only values, `number()` and the plural by
// `count === 1`.

const number = (value: number, locale: string) => new Intl.NumberFormat(locale).format(value);

const characters = (count: number, locale: string) =>
  `${number(count, locale)} ${count === 1 ? 'character' : 'characters'}`;

const en = {
  // The messages of the fields.
  required: () => 'Please fill out this field.',
  invalid: () => 'Please check your input.',
  email: () => 'Please enter a valid email address.',
  url: () => 'Please enter a valid URL.',
  choice: () => 'Please select one of the available options.',
  numberType: () => 'Please enter a number.',
  numberMin: ({ min }: { min: number }, locale: string) => `The value must be at least ${number(min, locale)}.`,
  numberMax: ({ max }: { max: number }, locale: string) => `The value must be at most ${number(max, locale)}.`,
  numberBetween: ({ min, max }: { min: number; max: number }, locale: string) =>
    `The value must be between ${number(min, locale)} and ${number(max, locale)}.`,
  numberStep: ({ step }: { step: number }, locale: string) =>
    `The value must be a multiple of ${number(step, locale)}.`,
  textMin: ({ count }: { count: number }, locale: string) => `Please enter at least ${characters(count, locale)}.`,
  textMax: ({ count }: { count: number }, locale: string) => `Please enter no more than ${characters(count, locale)}.`,
  dateType: () => 'Please enter a valid date.',
  listMin: ({ count }: { count: number }, locale: string) =>
    `Please add at least ${number(count, locale)} ${count === 1 ? 'item' : 'items'}.`,
  listMax: ({ count }: { count: number }, locale: string) =>
    `Please add no more than ${number(count, locale)} ${count === 1 ? 'item' : 'items'}.`,
  // The backend's messages.
  unique: () => 'This value is already taken.',
  linkedTwice: () => 'These two are already linked.',
  removeRestricted: () => 'It cannot be deleted: other records still refer to it.',
  actionNotPossible: () => 'This is not possible in the current state.',
  moveOutside: () => 'It can only be moved within its parent.',
  notFound: () => 'It no longer exists.',
  forbidden: () => 'You are not allowed to do this.',
  conflict: () => 'Someone else has changed it in the meantime. Please reload it.',
  unavailable: () => 'The server cannot be reached. Please try again.',
  failed: () => 'Something went wrong. Please try again.',
  // The lists, the pages, the dialogs.
  new: () => 'New',
  open: () => 'Open',
  edit: () => 'Edit',
  delete: () => 'Delete',
  add: () => 'Add',
  addRecord: ({ entity }: { entity: string }) => `Add ${entity.toLowerCase()}`,
  added: ({ title }: { title: string }) => `"${title}" was added.`,
  remove: () => 'Remove',
  // A file or an item of a form's field.
  removeItem: ({ title }: { title: string }) => `Remove ${title}`,
  removeQuestion: ({ title }: { title: string }) => `Remove "${title}"?`,
  removeManyQuestion: ({ count }: { count: number }, locale: string) =>
    `Remove ${number(count, locale)} ${count === 1 ? 'entry' : 'entries'}?`,
  removed: ({ count }: { count: number }, locale: string) =>
    count === 1 ? 'It was removed.' : `${number(count, locale)} entries were removed.`,
  upload: () => 'Upload',
  uploadRecords: ({ entity }: { entity: string }) => `Upload ${entity.toLowerCase()}`,
  uploaded: ({ count, title }: { count: number; title: string }, locale: string) =>
    count === 1 ? `"${title}" was uploaded.` : `${number(count, locale)} files were uploaded.`,
  files: () => 'Files',
  download: () => 'Download',
  noContent: () => 'There is no content behind this file.',
  apply: () => 'Apply',
  cancel: () => 'Cancel',
  save: () => 'Save',
  discardQuestion: () => 'Discard your changes?',
  discard: () => 'Discard',
  keepEditing: () => 'Keep editing',
  close: () => 'Close',
  overview: () => 'Overview',
  manage: ({ entity }: { entity: string }) => `Manage ${entity.toLowerCase()}`,
  // The records that are in no group of a list, below the groups.
  otherGroup: () => 'Other',
  newRecord: ({ entity }: { entity: string }) => `New ${entity.toLowerCase()}`,
  editRecord: ({ entity }: { entity: string }) => `Edit ${entity.toLowerCase()}`,
  created: ({ title }: { title: string }) => `"${title}" was created.`,
  saved: ({ title }: { title: string }) => `"${title}" was saved.`,
  deleteQuestion: ({ title }: { title: string }) => `Delete "${title}"?`,
  deleteManyQuestion: ({ count }: { count: number }, locale: string) =>
    `Delete ${number(count, locale)} ${count === 1 ? 'record' : 'records'}?`,
  deleteNote: () => 'This cannot be undone.',
  deleted: ({ count }: { count: number }, locale: string) =>
    count === 1 ? 'It was deleted.' : `${number(count, locale)} records were deleted.`,
  actionQuestion: ({ action, title }: { action: string; title: string }) => `${action}: "${title}"?`,
  actionDone: ({ action }: { action: string }) => `${action}: done.`,
  notFoundTitle: () => 'Not found',
  notFoundMessage: () => 'There is no such record. It may have been deleted.',
  // A card of an entity's first records.
  noRecords: () => 'Nothing here.',
  andMore: ({ count }: { count: number }, locale: string) => `and ${number(count, locale)} more`,
  loadFailed: () => 'This could not be loaded.',
  tryAgain: () => 'Try again',
  removeLink: () => 'Only the assignment is removed, both records stay.',
  yes: () => 'Yes',
  no: () => 'No',
  settings: () => 'Settings',
  navigation: () => 'Navigation',
  navTabs: () => 'Tabs',
  navTree: () => 'Sidebar',
  navRail: () => 'Icon rail',
  navAuto: () => 'By the width',
} as const;

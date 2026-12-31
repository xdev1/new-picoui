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
  numberMin: ({ min }: { min: number }, locale: string) => `The value must be at least ${number(min, locale)}.`,
  numberMax: ({ max }: { max: number }, locale: string) => `The value must be at most ${number(max, locale)}.`,
  textMin: ({ count }: { count: number }, locale: string) => `Please enter at least ${characters(count, locale)}.`,
  textMax: ({ count }: { count: number }, locale: string) => `Please enter no more than ${characters(count, locale)}.`,
  listMin: ({ count }: { count: number }, locale: string) =>
    `Please add at least ${number(count, locale)} ${count === 1 ? 'item' : 'items'}.`,
  listMax: ({ count }: { count: number }, locale: string) =>
    `Please add no more than ${number(count, locale)} ${count === 1 ? 'item' : 'items'}.`,
  // The backend's messages.
  unique: () => 'This value is already taken.',
  removeRestricted: () => 'It cannot be deleted: other records still refer to it.',
  actionNotPossible: () => 'This is not possible in the current state.',
  notFound: () => 'It no longer exists.',
  forbidden: () => 'You are not allowed to do this.',
  conflict: () => 'Someone else has changed it in the meantime. Please reload it.',
  failed: () => 'Something went wrong. Please try again.',
  // The lists, the pages, the dialogs.
  new: () => 'New',
  open: () => 'Open',
  edit: () => 'Edit',
  delete: () => 'Delete',
  add: () => 'Add',
  remove: () => 'Remove',
  // A file or an item of a form's field.
  removeItem: ({ title }: { title: string }) => `Remove ${title}`,
  removeManyQuestion: ({ count }: { count: number }, locale: string) =>
    `Remove ${number(count, locale)} ${count === 1 ? 'entry' : 'entries'}?`,
  removed: ({ count }: { count: number }, locale: string) =>
    count === 1 ? 'It was removed.' : `${number(count, locale)} entries were removed.`,
  uploaded: ({ count, title }: { count: number; title: string }, locale: string) =>
    count === 1 ? `"${title}" was uploaded.` : `${number(count, locale)} files were uploaded.`,
  cancel: () => 'Cancel',
  save: () => 'Save',
  discardQuestion: () => 'Discard your changes?',
  discard: () => 'Discard',
  keepEditing: () => 'Keep editing',
  // The records that are in no group of a list, below the groups.
  otherGroup: () => 'Other',
  created: ({ title }: { title: string }) => `"${title}" was created.`,
  saved: ({ title }: { title: string }) => `"${title}" was saved.`,
  deleteQuestion: ({ title }: { title: string }) => `Delete "${title}"?`,
  deleteManyQuestion: ({ count }: { count: number }, locale: string) =>
    `Delete ${number(count, locale)} ${count === 1 ? 'record' : 'records'}?`,
  deleteNote: () => 'This cannot be undone.',
  deleted: ({ count }: { count: number }, locale: string) =>
    count === 1 ? 'It was deleted.' : `${number(count, locale)} records were deleted.`,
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
} as const;

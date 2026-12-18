import { constant } from '../shared/utils.js';

export { EN };

// The kit's English texts (the namespace `appKit`), as functions of their values and the locale: its default where the
// app's adapter has no translation, and the master of its translations. Only values, `number()` and the plural by
// `count === 1`.

const number = (value: number, locale: string) => new Intl.NumberFormat(locale).format(value);

const characters = (count: number, locale: string) =>
  `${number(count, locale)} ${count === 1 ? 'character' : 'characters'}`;

const EN = constant({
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
  remove: () => 'Remove',
  save: () => 'Save',
  overview: () => 'Overview',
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
  removeLink: () => 'Remove the link only; the record stays.',
  yes: () => 'Yes',
  no: () => 'No',
  home: () => 'Home',
});

import type { FilePickerElement } from '../../components/file-picker/file-picker-element.js';
import type { FilePickerSelectDetail, OptionalValues } from '../../index.js';

export type { FilePickerAnswer, FilePickerHandle, FilePickerOptions };

/**
 * What a file picker of `useFilePicker()` is like: the element's properties of the same names, each
 * optional; one left out is the element's default.
 */
type FilePickerOptions = OptionalValues<
  Pick<
    FilePickerElement,
    | 'heading'
    | 'multiple'
    | 'mode'
    | 'view'
    | 'views'
    | 'columns'
    | 'filters'
    | 'places'
    | 'place'
    | 'preview'
    | 'service'
  >
>;

/**
 * How the user left a file picker: with what they chose and where the picker was then, or without
 * a choice (Cancel, Escape, the close button).
 */
type FilePickerAnswer =
  | { canceled: true }
  | ({ canceled: false } & FilePickerSelectDetail);

/** The file picker of `useFilePicker()`. */
type FilePickerHandle = {
  /**
   * Opens the picker and resolves when the user is done. `options` are on top of the hook's, for
   * this opening only (the place it starts with, what may be chosen). While it is open, a second
   * call gives the promise of the first.
   */
  pick: (options?: FilePickerOptions) => Promise<FilePickerAnswer>;
};

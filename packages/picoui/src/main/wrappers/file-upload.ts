import { DEFAULT_MAX_PARALLEL } from '../components/file-upload/core/store.js';
import { constant } from '../components/shared/utils.js';
import type { FileItem, FileUploadElement } from '../index.js';

export { fileUploadDefaults, resultsOf };

// The file upload's properties, each with its value for "not set": its class does not declare them.
const fileUploadDefaults = constant(
  {
    upload: null,
    accept: '',
    maxFiles: Infinity,
    maxFileSize: Infinity,
    maxParallel: DEFAULT_MAX_PARALLEL,
    multiple: false,
    manualUpload: false,
    previews: false,
    removeDone: false,
    density: 'normal',
    dropzonePosition: 'bottom',
    disabled: false,
    name: '',
    required: false,
    label: '',
    error: '',
  } as const satisfies Partial<Record<keyof FileUploadElement, unknown>>,
);

// The results of the uploaded files: the value of the form's field.
function resultsOf(items: readonly FileItem[]): readonly string[] {
  return items.flatMap((item) => (item.status === 'done' && item.result !== undefined ? [item.result] : []));
}

import type { FileItem } from '../index.js';

export { resultsOf };

// The results of the uploaded files: the value of the form's field.
function resultsOf(items: readonly FileItem[]): readonly string[] {
  return items.flatMap((item) => (item.status === 'done' && item.result !== undefined ? [item.result] : []));
}

import type { TableFilter } from '../../../kit/table/index.js';
import { selectFilter } from '../../../kit/table/index.js';
import { fileKinds } from '../../domain/index.js';
import { kindLabels } from './labels.js';

export { fileKindFilter, ownerFilter };

// The filter of a file's kind (document, image, …).
const fileKindFilter = selectFilter({
  options: fileKinds.map((kind) => ({ value: kind, label: kindLabels[kind] })),
  multiple: true,
});

// The filter of an owner: the given owners.
function ownerFilter(owners: readonly string[]): TableFilter {
  return selectFilter({ options: owners.map((owner) => ({ value: owner, label: owner })), multiple: true });
}

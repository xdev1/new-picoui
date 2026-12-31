import type { DomainData } from '../api/index.js';
import { fieldAt, isQueryable } from '../reading/paths.js';

export { isPath };

/** Whether a path leads to a field a list is sorted and filtered by. */
function isPath(domain: DomainData, entity: string, path: string): boolean {
  try {
    fieldAt(domain.model, entity, path);

    return isQueryable(domain, entity, path);
  } catch {
    return false;
  }
}

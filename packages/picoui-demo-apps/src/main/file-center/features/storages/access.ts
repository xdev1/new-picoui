import type { AppGroup } from 'app-api';

import type { StorageAccess, StorageLevel } from '../../infra/http/index.js';
import { EVERYBODY } from '../../infra/http/index.js';

export { accessOf, groupIdsOf, groupOptionsOf, namesOf };

/** What may be chosen: everybody, then the groups. */
const groupOptionsOf = (groups: readonly AppGroup[]) => [
  { value: EVERYBODY, label: 'Everybody' },
  ...groups.map(({ id, name }) => ({ value: id, label: name })),
];

/** Those with the level, in the order of the options; without the groups that are deleted. */
const groupIdsOf = (access: StorageAccess, level: StorageLevel, groups: readonly AppGroup[]): readonly string[] =>
  groupOptionsOf(groups).map(({ value }) => value).filter((id) => access[id] === level);

/** For a table: `Everybody, Editors`. */
const namesOf = (access: StorageAccess, level: StorageLevel, groups: readonly AppGroup[]): string =>
  groupOptionsOf(groups).filter(({ value }) => access[value] === level).map(({ label }) => label).join(', ');

type Chosen = { readonly editors: readonly string[]; readonly viewers: readonly string[] };

/** A group that is in both may edit. */
const accessOf = ({ editors, viewers }: Chosen): StorageAccess => ({
  ...Object.fromEntries(viewers.map((id) => [id, 'view'] as const)),
  ...Object.fromEntries(editors.map((id) => [id, 'edit'] as const)),
});

// The entry `app-kit`: an app's business, its ports and their adapters in memory, for any stack.

import { DataError } from './data/data-error.js';
import { inMemoryProvider, seed } from './data/in-memory.js';
import { inMemoryFiles } from './data/in-memory-files.js';
import { localSavedFilters } from './data/saved-filters.js';
import { defineDomain } from './dsl/domain.js';
import { action, entity, link } from './dsl/entity.js';
import {
  belongsTo,
  boolean,
  choice,
  computed,
  count,
  date,
  dateTime,
  email,
  fields,
  files,
  group,
  list,
  longText,
  number,
  password,
  text,
  time,
  url,
} from './dsl/fields.js';
import { computedValues, entityFilters, onSave } from './dsl/rules.js';

export type * from './api/index.js';
export {
  action,
  belongsTo,
  boolean,
  choice,
  computed,
  computedValues,
  count,
  DataError,
  date,
  dateTime,
  defineDomain,
  email,
  entity,
  entityFilters,
  fields,
  files,
  group,
  inMemoryFiles,
  inMemoryProvider,
  link,
  list,
  localSavedFilters,
  longText,
  number,
  onSave,
  password,
  seed,
  text,
  time,
  url,
};

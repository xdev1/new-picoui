// The entry `domain-spec`: how the business of an app is described, the ports to its backend, and their adapters in memory.

import { DataError } from './data/data-error.js';
import { inMemoryProvider, seed } from './data/in-memory.js';
import { inMemoryFiles } from './data/in-memory-files.js';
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
  onlyIf,
  password,
  text,
  time,
  url,
} from './dsl/fields.js';
import { allowChanges, checkSave, computedValues, entityFilters, onRemove, onSave } from './dsl/rules.js';

export type * from './api/index.js';
export {
  action,
  allowChanges,
  belongsTo,
  boolean,
  checkSave,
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
  longText,
  number,
  onlyIf,
  onRemove,
  onSave,
  password,
  seed,
  text,
  time,
  url,
};

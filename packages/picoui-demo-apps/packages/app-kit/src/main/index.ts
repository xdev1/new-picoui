// The entry `app-kit`: an app's business, its ports and their adapters in memory, for any stack, and its views without a
// framework.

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
  onlyIf,
  password,
  text,
  time,
  url,
} from './dsl/fields.js';
import { allowChanges, checkSave, computedValues, entityFilters, onRemove, onSave } from './dsl/rules.js';
import { iconImages } from './shared/icon-images.js';
import { appElement, bindField, defineApp, entityModule, kitOf, listOf, page, related } from './vanilla/index.js';

export type * from './api/index.js';
export type { DataChanges } from './data/data-changes.js';
export type { ListState, RecordState } from './data/states.js';
export type { GroupedRecords } from './list/ordered-list.js';
export type { KitTexts } from './texts/texts.js';
export type * from './vanilla/index.js';
export {
  action,
  allowChanges,
  appElement,
  belongsTo,
  bindField,
  boolean,
  checkSave,
  choice,
  computed,
  computedValues,
  count,
  DataError,
  date,
  dateTime,
  defineApp,
  defineDomain,
  email,
  entity,
  entityFilters,
  entityModule,
  fields,
  files,
  group,
  iconImages,
  inMemoryFiles,
  inMemoryProvider,
  kitOf,
  link,
  list,
  listOf,
  localSavedFilters,
  longText,
  number,
  onlyIf,
  onRemove,
  onSave,
  page,
  password,
  related,
  seed,
  text,
  time,
  url,
};

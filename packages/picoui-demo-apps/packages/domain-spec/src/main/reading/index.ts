// The entry `domain-spec/reading`: what the views of a domain are made with (`app-kit`). No app needs it.

export type {
  AnyAction,
  AnyEntity,
  DomainData,
  DomainEntity,
  EntityMap,
  FieldData,
  Fields,
  FieldValue,
  FilterDefinition,
  FreeKeys,
  InnerOf,
  PageOf,
  PathOf,
  RelationOf,
  SortOf,
  TargetOf,
  ValueAtPath,
  ViewRecordOf,
  ViewWhereOf,
} from '../api/index.js';
export { checkFields, checkRecord } from './check.js';
export { isBlank, sameValue } from './compare.js';
export { fieldAt, isQueryable, partsOf } from './paths.js';

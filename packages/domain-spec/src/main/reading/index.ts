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
  Sort,
  SortOf,
  TargetOf,
  ValueAtPath,
  ViewRecordOf,
  ViewWhereOf,
} from '../api/index.js';
export { builtInCodes, checkFields, checkRecord } from './check.js';
export type { OperandReader, QueryErrorCode } from './check-condition.js';
export { checkCondition, checkQuery, conditionOperators, QueryError } from './check-condition.js';
export { isBlank, sameValue } from './compare.js';
export { fieldsOf, isMany, singleOf, startOf, targetOf } from './fields.js';
export { fieldAt, isQueryable, orderOf, partsOf } from './paths.js';

// The entry `domain-spec/reading`: what reads a domain needs, a backend's adapter or a kit of views.

import { isAsked, withoutUnasked } from './shared/conditions.js';
import {
  editableKeys,
  editedKeys,
  fieldAt,
  fieldPaths,
  groupTargetOf,
  isLink,
  ownFilterOf,
  relationsTo,
} from './shared/model.js';
import { compareValues, isEmpty, readPath, sameValue } from './shared/values.js';

export type { Relation } from './shared/model.js';
export {
  compareValues,
  editableKeys,
  editedKeys,
  fieldAt,
  fieldPaths,
  groupTargetOf,
  isAsked,
  isEmpty,
  isLink,
  ownFilterOf,
  readPath,
  relationsTo,
  sameValue,
  withoutUnasked,
};

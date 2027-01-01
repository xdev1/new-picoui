import type { FieldData, Fields, Problem, TextFieldData } from '../api/index.js';
import { checkValue } from '../reading/check.js';
import { defaultOf, isMany, isUnique } from '../reading/fields.js';
import { readValue } from '../reading/read.js';

export { checkDescribed, checkName, checkOnDelete };

// A name is a part of a path (`address.city`) and of an action's key (`meeting.cancel`, `meeting:import`).
const namePattern = /^[A-Za-z][A-Za-z\d_]*$/;

/**
 * Throws for a name that is none: letters, digits and `_`, a letter first; and for one that every
 * object has already.
 */
function checkName(what: string, name: string): void {
  if (!namePattern.test(name)) {
    throw new Error(`${what} "${name}": a name has letters, digits and "_", a letter first.`);
  }

  if (name in Object.prototype) {
    throw new Error(`${what} "${name}": every object of JavaScript has that name already.`);
  }
}

/**
 * Throws for fields that say what cannot be: a name that is none, limits that leave no value, a
 * default that is no value of its field, within a group, a list or a state what only a field
 * of the record itself can be (`restricted`, `unique`, computed), and there and in a computed
 * field what only a relation that a record keeps as its own says (`checkOnDelete`).
 */
function checkDescribed(owner: string, fields: Fields, within = ''): void {
  for (const [name, field] of Object.entries(fields)) {
    const path = `${within}${name}`;

    checkName(`${owner}: the field`, name);

    if (within !== '') {
      checkInner(owner, path, field);
      checkOnDelete(owner, path, field, 'is within another field');
    } else if (field.computed) {
      checkOnDelete(owner, path, field, 'is computed');
    }

    checkLimits(owner, path, field);
    checkDefault(owner, path, field);

    if (field.kind === 'group' || field.kind === 'list') {
      checkDescribed(owner, field.fields, `${path}.`);
    } else if (field.kind === 'oneOf') {
      checkStates(owner, path, field.states);
    }
  }
}

const textKinds: readonly string[] = ['text', 'longText', 'email', 'url', 'password'];

// A state's name is a value, a text; its fields are fields like any other.
function checkStates(owner: string, path: string, states: Readonly<Record<string, Fields>>): void {
  const seen = new Map<string, FieldData>();

  for (const fields of Object.values(states)) {
    checkDescribed(owner, fields, `${path}.`);

    for (const [name, field] of Object.entries(fields)) {
      const other = seen.get(name);

      // A path names the field of every state that has it: they are sorted and compared as one.
      if (other !== undefined && stateFormOf(other) !== stateFormOf(field)) {
        throw new Error(`${owner}: "${path}.${name}" is another kind of field in two states.`);
      }

      seen.set(name, field);
    }
  }
}

const stateFormOf = (field: FieldData): string =>
  JSON.stringify([
    field.kind,
    isMany(field),
    field.kind === 'relation' ? field.target : field.kind === 'choice' ? field.values : '',
  ]);

function checkInner(owner: string, path: string, field: FieldData): void {
  const refused = field.restricted ? '`restricted`' : isUnique(field) ? '`unique`' : field.computed ? 'computed' : '';

  if (refused !== '') {
    throw new Error(`${owner}: "${path}" is ${refused}, which only a field of the record itself is.`);
  }
}

/**
 * Throws for a relation that says what becomes of its record when the other one is deleted
 * (`partOf`, `onDelete: 'clear'`) where that is nothing: `why` no record keeps it as its own field.
 */
function checkOnDelete(owner: string, path: string, field: FieldData, why: string): void {
  if (field.kind !== 'relation' || field.onDelete === 'restrict') {
    return;
  }

  const what = field.onDelete === 'cascade'
    ? 'it is no part of another record (`partOf`)'
    : 'nothing clears it (`onDelete`)';

  throw new Error(`${owner}: "${path}" ${why}, so ${what}.`);
}

function checkLimits(owner: string, path: string, field: FieldData): void {
  const pairs: readonly (readonly [string, number | undefined, string, number | undefined])[] = field.kind === 'number'
    ? [['min', field.min, 'max', field.max]]
    : field.kind === 'list'
    ? [['minItems', field.minItems, 'maxItems', field.maxItems]]
    : textKinds.includes(field.kind)
    ? [['minLength', (field as TextFieldData).minLength, 'maxLength', (field as TextFieldData).maxLength]]
    : [];

  for (const [low, min, high, max] of pairs) {
    if (min !== undefined && max !== undefined && min > max) {
      throw new Error(`${owner}: "${path}" has a \`${low}\` above its \`${high}\`.`);
    }
  }

  if (field.kind === 'choice' && new Set(field.values).size !== field.values.length) {
    throw new Error(`${owner}: "${path}" has a value twice.`);
  }
}

// `today` is known only when a record is made; a state's default is one of its names by its type.
function checkDefault(owner: string, path: string, field: FieldData): void {
  const start = defaultOf(field);
  const isLater = typeof start === 'object' && start !== null && 'ref' in start;

  if (start === undefined || isLater || field.kind === 'oneOf' || isMany(field)) {
    return;
  }

  const problems: Problem[] = [];
  const value = readValue(field, start, path, problems);
  const [problem] = [...problems, ...checkValue(field, value, path)];

  if (problem !== undefined) {
    throw new Error(`${owner}: the default of "${path}" is no value of it (${problem.code}).`);
  }
}

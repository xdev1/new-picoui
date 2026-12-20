import { declarationOf } from '../components/shared/component.js';
import type { FieldOption } from '../index.js';

export type { PropSyncOptions };
export { createPropSync };

type PropSyncOptions = {
  // Members to set like the declared props, though the class does not declare them as such, each with its value for
  // "not set" (`defaultValue`, the `options` of a select).
  defaults?: Readonly<Record<string, unknown>>;
  // What is set only when given, after the rest and in this order: the field's value (else the field keeps the
  // user's), what only a script may have set, and a select's `options` (else it has its option elements).
  onlyGiven?: readonly string[];
};

/**
 * What the wrappers of every framework do with an element's props: the returned function sets the element's
 * properties from the given ones of the same names, only those that changed. The class says which there are
 * (`declarationOf`), in its order; one that is not given gets its default.
 */
function createPropSync(
  type: CustomElementConstructor,
  { defaults = {}, onlyGiven = [] }: PropSyncOptions,
): (element: HTMLElement, given: object) => void {
  let table: ReadonlyMap<string, unknown> | undefined;

  return (element, given) => {
    table ??= defaultsOf(type, defaults, onlyGiven);

    for (const [property, unset] of table) {
      const value: unknown = Reflect.get(given, property) ?? unset;

      if (Reflect.get(element, property) !== value) {
        Reflect.set(element, property, value);
      }
    }

    for (const property of onlyGiven) {
      const value: unknown = Reflect.get(given, property);

      if (value !== undefined && !isSameValue(Reflect.get(element, property), value)) {
        Reflect.set(element, property, value);
      }
    }
  };
}

function defaultsOf(
  type: CustomElementConstructor,
  defaults: Readonly<Record<string, unknown>>,
  onlyGiven: readonly string[],
): ReadonlyMap<string, unknown> {
  // An accessor the class defines itself is no prop: `defaults` names it, where it is to be set.
  const declared = (declarationOf(type)?.props ?? []).map((prop) => [prop.name, prop.default] as const);

  return new Map([...declared, ...Object.entries(defaults)].filter(([name]) => !onlyGiven.includes(name)));
}

// A field's value; a list of values or of picked options is compared by its entries: the element gives a new list at
// every read.
function isSameValue(a: unknown, b: unknown): boolean {
  return a === b
    || (isList(a) && isList(b) && a.length === b.length && a.every((each, index) => isSameEntry(each, b[index]!)));
}

function isSameEntry(a: string | FieldOption, b: string | FieldOption): boolean {
  return a === b
    || (typeof a === 'object'
      && typeof b === 'object'
      && a.value === b.value
      && a.label === b.label
      && a.description === b.description
      && (a.disabled === true) === (b.disabled === true));
}

const isList = (value: unknown): value is readonly (string | FieldOption)[] => Array.isArray(value);

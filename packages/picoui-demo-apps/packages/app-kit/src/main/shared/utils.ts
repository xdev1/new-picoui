import type { AnyEntity } from '../api/index.js';

export { humanize, isEntity, isList, textKey, withoutUndefined };

const isEntity = (value: object): value is AnyEntity => 'kind' in value && value.kind === 'entity' && 'fields' in value;

const isList = <T>(value: T): value is Extract<T, readonly unknown[]> => Array.isArray(value);

// The keys that are set: an `undefined` key is left out, so it hides nothing when spread over defaults.
function withoutUndefined<T extends object>(value: T): Partial<T> {
  return Object.fromEntries(Object.entries(value).filter(([, each]) => each !== undefined)) as Partial<T>;
}

// A name made readable: `contractStart` gives `Contract start`.
function humanize(name: string): string {
  const words = name.replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/[_.-]+/g, ' ').trim().toLowerCase();

  return words.charAt(0).toUpperCase() + words.slice(1);
}

// A flat camelCase text key of its parts: `organization`, `address.city` gives `organizationAddressCity`.
function textKey(...parts: readonly string[]): string {
  const words = parts.flatMap((part) => part.split('.')).filter((part) => part !== '');

  return words.map((word, index) => (index === 0 ? word : word.charAt(0).toUpperCase() + word.slice(1))).join('');
}

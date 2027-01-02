import type { z } from 'zod';

import type { FieldConfig, FieldKind, FieldSpec, Resource, ResourceConfig, ResourceRecord } from '../api.js';

export { readableName, resource };

// The parts of a Zod schema's definition that say what a field is.
type Definition = {
  readonly type: string;
  readonly format?: string;
  readonly innerType?: Schema;
  readonly element?: Schema;
  readonly entries?: Readonly<Record<string, unknown>>;
};

type Schema = { readonly _zod: { readonly def: Definition } };

const wrappers = ['optional', 'nullable', 'default', 'prefault', 'readonly', 'nonoptional'] as const;
const optionals = ['optional', 'nullable', 'default', 'prefault'] as const;

// The names the list's address has for itself.
const reservedNames = ['page', 'sort', 'dir', 'search'] as const;

/** `orderDate` as `Order date`. */
function readableName(key: string): string {
  const words = key.replaceAll(/([a-z\d])([A-Z])/g, '$1 $2').replaceAll(/[-_]+/g, ' ').toLowerCase();

  return words.charAt(0).toUpperCase() + words.slice(1);
}

function kindOf(key: string, schema: Schema): { kind: FieldKind; values: readonly string[]; required: boolean } {
  let { def } = schema._zod;
  let required = true;

  while ((wrappers as readonly string[]).includes(def.type) && def.innerType !== undefined) {
    required &&= !(optionals as readonly string[]).includes(def.type);
    def = def.innerType._zod.def;
  }

  const values = (entries: Definition['entries']) => Object.values(entries ?? {}).map(String);

  switch (def.type) {
    case 'string':
      return {
        kind: def.format === 'date'
          ? 'date'
          : def.format === 'datetime'
          ? 'dateTime'
          : def.format === 'email'
          ? 'email'
          : 'text',
        values: [],
        required,
      };
    case 'number':
    case 'int':
      return { kind: 'number', values: [], required };
    case 'boolean':
      return { kind: 'boolean', values: [], required: false };
    case 'enum':
      return { kind: 'enum', values: values(def.entries), required };
    case 'array':
      if (def.element?._zod.def.type === 'enum') {
        return { kind: 'enums', values: values(def.element._zod.def.entries), required: false };
      }
  }

  throw new Error(`pico-crud: the field "${key}" has a type that is not supported.`);
}

/**
 * A record type of the app: its schema, its server calls and how it shows.
 *
 * ```ts
 * const customers = resource({
 *   name: 'customers',
 *   schema: z.object({ name: z.string().min(1) }),
 *   data: { list, get, getMany, create, update, remove },
 *   title: (customer) => customer.name,
 * });
 * ```
 */
function resource<S extends z.ZodObject, T extends ResourceRecord>(config: ResourceConfig<S, T>): Resource<T> {
  const configured = (config.fields ?? {}) as Readonly<Record<string, FieldConfig<T> | undefined>>;
  const fields = Object.entries(config.schema.shape as Record<string, Schema>).map(([key, schema]): FieldSpec<T> => {
    if ((reservedNames as readonly string[]).includes(key)) {
      throw new Error(`pico-crud: a field cannot be named "${key}".`);
    }

    return { ...configured[key], key, label: configured[key]?.label ?? readableName(key), ...kindOf(key, schema) };
  });

  return {
    name: config.name,
    label: config.label ?? readableName(config.name),
    ...(config.singular === undefined ? {} : { singular: config.singular }),
    ...(config.subtitle === undefined ? {} : { subtitle: config.subtitle }),
    ...(config.icon === undefined ? {} : { icon: config.icon }),
    schema: config.schema,
    data: config.data,
    title: (record) => config.title(record),
    fields,
    columns: config.columns ?? fields.slice(0, 4).map(({ key }) => key),
    related: config.related ?? [],
    ...(config.form === undefined ? {} : { form: config.form }),
    can: config.can ?? {},
    actions: config.actions ?? {},
  };
}

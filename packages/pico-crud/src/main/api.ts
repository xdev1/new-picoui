import type { ReactNode } from 'react';
import type { z } from 'zod';

import type { FieldBinding, IconContent, RowPage, RowQuery } from 'picoui/react';

export type {
  AnyResource,
  FieldConfig,
  FieldKind,
  FieldSpec,
  FormFields,
  RecordId,
  Resource,
  ResourceAction,
  ResourceConfig,
  ResourceData,
  ResourceRecord,
  Rights,
};

type RecordId = string | number;

/** What every record has; `version` is given back with an update, where the server sends one. */
type ResourceRecord = { readonly id: RecordId; readonly version?: unknown };

/** The app's server calls. Without `create`, `update` or `remove`, that is not offered. */
type ResourceData<T extends ResourceRecord> = {
  /** A page of the records: paged, sorted, searched and filtered by the server. */
  list(query: RowQuery, signal: AbortSignal): Promise<RowPage<T>>;
  /** One record, `undefined` when there is none. The id is a text, as the address has it. */
  get(id: string, signal: AbortSignal): Promise<T | undefined>;
  /** The records of these ids, for the names of references. */
  getMany(ids: readonly RecordId[], signal: AbortSignal): Promise<readonly T[]>;
  /** Throws a `ValidationError` for what the server refuses. */
  create?(values: Record<string, unknown>): Promise<T>;
  /** `changes`: only the changed fields, an emptied one `null`. */
  update?(id: RecordId, changes: Record<string, unknown>, options: { version: unknown }): Promise<T>;
  remove?(ids: readonly RecordId[]): Promise<void>;
};

type FieldConfig<T> = {
  /** Without one: the key, made readable. */
  label?: string;
  /** The texts of an enum's values. */
  options?: Readonly<Record<string, string>>;
  /** The field's value is the id of a record of this resource. */
  reference?: AnyResource;
  /** A text of several lines. */
  multiline?: boolean;
  /** The value as the table and the record's page show it. */
  cell?(record: T): ReactNode;
  /** The app's own control in a form. */
  input?(bind: FieldBinding<unknown>, label: string): ReactNode;
};

type FieldKind = 'text' | 'email' | 'number' | 'boolean' | 'date' | 'dateTime' | 'enum' | 'enums';

/** A field as the views need it: its configuration and what the schema says of it. */
type FieldSpec<T> = FieldConfig<T> & {
  readonly key: string;
  readonly label: string;
  readonly kind: FieldKind;
  readonly values: readonly string[];
  readonly required: boolean;
};

/** The fields a `form` places: `<field.name />`. */
type FormFields<K extends string = string> = { readonly [key in K]: () => ReactNode };

/** Whether to offer it; the server checks the rights itself. */
type Rights<T> = {
  create?(): boolean;
  update?(record: T): boolean;
  remove?(record: T): boolean;
};

type ResourceAction<T> = {
  label: string;
  /** Asked before it runs. */
  confirm?: string;
  danger?: boolean;
  /** The records it is there for. */
  visible?(record: T): boolean;
  run(records: readonly T[]): Promise<unknown>;
};

type ResourceConfig<S extends z.ZodObject, T extends ResourceRecord> = {
  /** The path of its pages, and the name its data is cached under. */
  name: string;
  /** What several of them are called; without it the name, made readable. */
  label?: string;
  /** What one of them is called, as in "New customer"; without it, the button says "New". */
  singular?: string;
  /** Below the heading of its list. */
  subtitle?: string;
  /** Beside its name in the navigation. */
  icon?: IconContent;
  schema: S;
  data: ResourceData<T>;
  /** What a record is called. */
  title(record: T): string;
  fields?: { readonly [K in keyof S['shape'] & string]?: FieldConfig<T> };
  /** The table's columns; without it the first four fields. */
  columns?: readonly (keyof S['shape'] & string)[];
  /**
   * The names of the resources whose records show as tabs on a record's page: each has a field with a `reference`
   * to this one. Names, as two resources cannot name each other as values.
   */
  related?: readonly string[];
  /** The layout of a record's page and its forms; without it all fields, one below the other. */
  form?(field: FormFields<keyof S['shape'] & string>): ReactNode;
  can?: Rights<T>;
  actions?: Readonly<Record<string, ResourceAction<T>>>;
};

type Resource<T extends ResourceRecord> = {
  readonly name: string;
  readonly label: string;
  readonly singular?: string;
  readonly subtitle?: string;
  readonly icon?: IconContent;
  readonly schema: z.ZodObject;
  readonly data: ResourceData<T>;
  title(record: T): string;
  readonly fields: readonly FieldSpec<T>[];
  readonly columns: readonly string[];
  readonly related: readonly string[];
  form?(field: FormFields): ReactNode;
  readonly can: Rights<T>;
  readonly actions: Readonly<Record<string, ResourceAction<T>>>;
};

/** A resource of any record type: its functions are methods, so every resource is one. */
type AnyResource = Resource<ResourceRecord>;

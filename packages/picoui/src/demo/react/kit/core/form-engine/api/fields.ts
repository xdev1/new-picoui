import type { z } from 'zod';

import type { FieldBinding } from '../../../../../../main/react/index.js';

export type { FieldBindingOf, FormFields };

/**
 * The binding of a field whose value is `T`, as the package's fields take it: a string, an enum's value or a
 * date a string field (`''` while empty), a number `number | null`, a boolean `boolean`, a list a readonly array (of
 * strings for strings and an enum's values).
 */
type FieldBindingOf<T> = [T] extends [string] ? FieldBinding<string>
  : [T] extends [number] ? FieldBinding<number | null>
  : [T] extends [boolean] ? FieldBinding<boolean>
  : [T] extends [Date] ? FieldBinding<string>
  : [T] extends [readonly string[]] ? FieldBinding<readonly string[]>
  : [T] extends [readonly (infer E)[]] ? FieldBinding<readonly E[]>
  : FieldBinding<T | undefined>;

type Unwrap<T> = T extends z.ZodOptional<infer I> ? Unwrap<I>
  : T extends z.ZodNullable<infer I> ? Unwrap<I>
  : T extends z.ZodDefault<infer I> ? Unwrap<I>
  : T;

/** The bindings of a form's fields, nested like its schema: `<TextField bind={field.name} />`. */
type FormFields<Shape> = {
  [K in keyof Shape]: Unwrap<Shape[K]> extends z.ZodObject<infer S> ? FormFields<S>
    : FieldBindingOf<NonNullable<z.input<Unwrap<Shape[K]>>>>;
};

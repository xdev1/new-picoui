export type { Brand, BuiltInCode, BuiltInParams, Id, IdType, Named, Problem, Result, ValueOf };

declare const brand: unique symbol;

/** Marks a value as one of a named type, for the compiler only. */
type Brand<N extends string> = { readonly [brand]: N };

/** The id of a record of the entity `N`: a text at run time, but no other entity's id. */
type Id<N extends string = string> = string & Brand<N>;

/** What is wrong with a value: at which field, and what. */
type Problem = {
  /** The field's path (`address.city`, `lines.2.quantity`); `''` for a value that is in no record. */
  readonly field: string;
  /**
   * What is wrong, the key of its text: a built-in code (`BuiltInCode`), the name of a check of the
   * app's, or a code a rule refuses with (the domain's `errors`).
   */
  readonly code: string;
  /** What its text needs: `{ min: 5 }`; a built-in code's are `BuiltInParams`. */
  readonly params?: Readonly<Record<string, unknown>>;
};

/** What a built-in code's text needs. */
type BuiltInParams = {
  readonly min: { readonly min: number };
  readonly max: { readonly max: number };
  readonly minLength: { readonly min: number };
  readonly maxLength: { readonly max: number };
  readonly minItems: { readonly min: number };
  readonly maxItems: { readonly max: number };
};

/**
 * The codes every app has: of the fields' own checks, and those only an engine gives (`unknown`,
 * `readOnly`, `notFound`, `unique`, `file`).
 */
type BuiltInCode =
  | keyof BuiltInParams
  | 'required'
  | 'type'
  | 'choice'
  | 'email'
  | 'url'
  | 'unknown'
  | 'readOnly'
  | 'notFound'
  | 'unique'
  | 'file';

/** A value that was checked, or what is wrong with it. */
type Result<V> =
  | { readonly ok: true; readonly value: V }
  | { readonly ok: false; readonly error: { readonly kind: 'invalid'; readonly problems: readonly Problem[] } };

/** An entity's id, as a type of its own (`id()`). */
type IdType<N extends string = string> = {
  readonly kind: 'id';
  /** The entity's name. */
  readonly name: N;
  /** An id of the app's own code; an empty one throws. */
  of(value: string): Id<N>;
  /** An id from outside. */
  parse(value: unknown): Result<Id<N>>;
};

// A choice's values are a type already.
type Named<N extends string, X> = [X] extends [string] ? (string extends X ? X & Brand<N> : X) : X & Brand<N>;

/** The type of an id or a value type: `type BoardId = ValueOf<typeof BoardId>`. */
type ValueOf<T> = T extends { of(value: never): infer V } ? V : never;

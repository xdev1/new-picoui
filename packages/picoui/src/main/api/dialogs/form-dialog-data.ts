export type { FormDialogData };

/**
 * The data collected from a form dialog. Extends the standard `FormData`, so the whole native API
 * (`get`, `getAll`, `has`, `entries`, …) is available, and adds small typed accessors that handle
 * missing values and coercion for the common cases.
 */
declare class FormDialogData extends FormData {
  /** First value for `key` as a string; `null` if absent (or the field is a File). */
  string(key: string): string | null;
  /** First value for `key` as a string; `fallback` if absent. */
  string(key: string, fallback: string): string;

  /** Every value for `key` as strings (File entries are skipped). */
  strings(key: string): string[];

  /** First value for `key` as a number; `null` if absent, blank, or not numeric. */
  number(key: string): number | null;
  /** First value for `key` as a number; `fallback` if absent, blank, or not numeric. */
  number(key: string, fallback: number): number;

  /** Every value for `key` as numbers (blank and non-numeric entries are skipped). */
  numbers(key: string): number[];

  /**
   * Interpret `key` as a boolean. Absent → `false`; present with a falsy string (`""`, `"0"`,
   * `"false"`, `"off"`, `"no"`) → `false`; otherwise `true`. This matches checkbox semantics: a
   * checked box is present (value `"on"` → `true`), an unchecked box is absent (→ `false`).
   */
  boolean(key: string): boolean;

  /** First value for `key` as an integer; `null` if absent, blank, or not a whole number. */
  integer(key: string): number | null;
  /** First value for `key` as an integer; `fallback` if absent, blank, or not a whole number. */
  integer(key: string, fallback: number): number;

  /**
   * First value for `key` parsed as a `Date` (accepts the values produced by `date` and
   * `datetime-local` inputs); `null` if absent, blank, or unparseable.
   */
  date(key: string): Date | null;
  /** As `date(key)` but returns `fallback` instead of `null`. */
  date(key: string, fallback: Date): Date;

  /** First value for `key` if it is a File; otherwise `null`. */
  file(key: string): File | null;

  /** Every File value for `key`. */
  files(key: string): File[];

  /** The distinct field names present, in first-seen order. */
  fieldNames(): string[];

  /**
   * A plain object of all entries: a key seen once maps to its single value, a key seen more than
   * once maps to an array of its values.
   */
  toRecord(): Record<string, FormDataEntryValue | FormDataEntryValue[]>;
}

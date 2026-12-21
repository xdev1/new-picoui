import type * as api from '../../api/dialogs/form-dialog-data.js';

export { FormDialogData };

// -------------------------------------------------------------------
// # FormDialogData
// -------------------------------------------------------------------

/** Values treated as `false` by `boolean()`, compared case-insensitively. */
const falsyFormValues: readonly string[] = ['', '0', 'false', 'off', 'no'];

/** True if `value` is a File. Guards against `File` being undefined off the DOM. */
function isFile(value: unknown): value is File {
  return typeof File !== 'undefined' && value instanceof File;
}

// The class of its declaration (`api/dialogs/form-dialog-data.ts`), which has the members' descriptions.
class FormDialogData extends FormData implements api.FormDialogData {
  string(key: string): string | null;
  string(key: string, fallback: string): string;
  string(key: string, fallback: string | null = null): string | null {
    const value = this.get(key);
    return typeof value === 'string' ? value : fallback;
  }

  strings(key: string): string[] {
    return this.getAll(key).filter((v): v is string => typeof v === 'string');
  }

  number(key: string): number | null;
  number(key: string, fallback: number): number;
  number(key: string, fallback: number | null = null): number | null {
    const value = this.get(key);
    if (typeof value !== 'string' || value.trim() === '') {
      return fallback;
    }
    const parsed = Number(value);
    return Number.isNaN(parsed) ? fallback : parsed;
  }

  numbers(key: string): number[] {
    const result: number[] = [];
    for (const value of this.strings(key)) {
      if (value.trim() === '') continue;
      const parsed = Number(value);
      if (!Number.isNaN(parsed)) result.push(parsed);
    }
    return result;
  }

  boolean(key: string): boolean {
    const value = this.get(key);
    if (value == null) return false;
    if (typeof value !== 'string') return true; // a submitted File counts as present
    return !falsyFormValues.includes(value.trim().toLowerCase());
  }

  integer(key: string): number | null;
  integer(key: string, fallback: number): number;
  integer(key: string, fallback: number | null = null): number | null {
    const parsed = this.number(key);
    return parsed !== null && Number.isInteger(parsed) ? parsed : fallback;
  }

  date(key: string): Date | null;
  date(key: string, fallback: Date): Date;
  date(key: string, fallback: Date | null = null): Date | null {
    const value = this.string(key);
    if (value === null || value.trim() === '') {
      return fallback;
    }
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? fallback : parsed;
  }

  file(key: string): File | null {
    const value = this.get(key);
    return isFile(value) ? value : null;
  }

  files(key: string): File[] {
    return this.getAll(key).filter(isFile);
  }

  fieldNames(): string[] {
    return [...new Set(this.keys())];
  }

  toRecord(): Record<string, FormDataEntryValue | FormDataEntryValue[]> {
    const result: Record<string, FormDataEntryValue | FormDataEntryValue[]> = {};

    for (const [key, value] of this) {
      const existing = result[key];

      if (existing === undefined) {
        result[key] = value;
      } else if (Array.isArray(existing)) {
        existing.push(value);
      } else {
        result[key] = [existing, value];
      }
    }

    return result;
  }
}

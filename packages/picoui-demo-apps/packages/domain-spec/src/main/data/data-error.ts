import type { DataErrorKind, FieldMessage } from '../api/index.js';

export { DataError };

type DataErrorOptions = {
  /** The message for the whole record (a text key with its values). */
  message?: FieldMessage;
  /** `invalid`: the messages by field path. */
  fields?: Readonly<Record<string, FieldMessage>>;
};

/**
 * An error of the data provider that the views know how to show: not found, not allowed, changed by someone else,
 * invalid values, the backend not reachable. Any other error is a bug, shown as a general error.
 */
class DataError extends Error {
  readonly kind: DataErrorKind;
  readonly fields: Readonly<Record<string, FieldMessage>>;
  readonly detail: FieldMessage | undefined;

  constructor(kind: DataErrorKind, options: DataErrorOptions = {}) {
    super(options.message?.key ?? kind);
    this.name = 'DataError';
    this.kind = kind;
    this.fields = options.fields ?? {};
    this.detail = options.message;
  }
}

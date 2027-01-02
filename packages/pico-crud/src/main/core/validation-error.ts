export { ValidationError };

/** What the server refuses, thrown by `create` and `update`: messages by field, and one for the whole form. */
class ValidationError extends Error {
  readonly fieldErrors: Readonly<Record<string, string>>;

  constructor(fieldErrors: Readonly<Record<string, string>>, formError = '') {
    super(formError);
    this.name = 'ValidationError';
    this.fieldErrors = fieldErrors;
  }
}

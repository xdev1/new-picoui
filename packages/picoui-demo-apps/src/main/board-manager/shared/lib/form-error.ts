import { AppError } from './app-error.js';
import { translateKey } from './i18n/index.js';

export { formErrorMessage };

// The message of a form whose save failed (the form dialog's note; `MicroAppProvider`'s `formErrorMessage`): the fake
// server's errors are meant for the user (an `AppError`: a key of `errors` and its values, translated here).
const formErrorMessage = (error: unknown): string | undefined =>
  error instanceof AppError ? translateKey(`errors.${error.key}`, error.params) : undefined;

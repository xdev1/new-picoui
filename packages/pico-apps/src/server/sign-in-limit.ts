export { SignInLimit };

const MAX_FAILURES = 10;
const WINDOW = 15 * 60 * 1000;
const MAX_LOGINS = 10_000;

/**
 * Stops the guessing of a user's password: after ten wrong ones none counts for a quarter of an hour. By the login, in
 * memory: behind a proxy every request has the same address.
 */
class SignInLimit {
  readonly #failures = new Map<string, { count: number; until: number }>();

  isReached(login: string): boolean {
    const failure = this.#failures.get(keyOf(login));

    return failure !== undefined && failure.count >= MAX_FAILURES && failure.until > Date.now();
  }

  /** Counts an attempt before its password is checked, so many at once count too. */
  count(login: string): void {
    const key = keyOf(login);
    const last = this.#failures.get(key);
    const isRunning = last !== undefined && last.until > Date.now();

    this.#failures.delete(key);
    this.#failures.set(key, isRunning ? { ...last, count: last.count + 1 } : { count: 1, until: Date.now() + WINDOW });

    // Not without end for made-up logins: the oldest go.
    if (this.#failures.size > MAX_LOGINS) {
      this.#failures.delete(this.#failures.keys().next().value!);
    }
  }

  reset(login: string): void {
    this.#failures.delete(keyOf(login));
  }
}

const keyOf = (login: string) => login.toLowerCase();

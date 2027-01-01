import type { AddressedFile } from '../api/index.js';

export type { AddressOptions, SignedFile };
export { SignedAddresses };

type AddressOptions = {
  /** Where the app's server answers with `serve()`: `/files`, or a whole URL. Without a query. */
  readonly url: string;
  /**
   * What the addresses are signed with: at least 32 characters that nobody guesses, the same on
   * every server. Who knows it reads every file.
   */
  readonly secret: string;
  /** How long an address works: an hour by default. */
  readonly urlLifetime?: Temporal.Duration;
  /** What time it is: the computer's clock by default; a test gives its own. */
  readonly clock?: () => Temporal.Instant;
};

/** What an address says, once its signature is checked. */
type SignedFile = AddressedFile & {
  readonly tenant: string;
  /** For how long it still works, in seconds. */
  readonly secondsLeft: number;
};

const MIN_SECRET_LENGTH = 32;

const names = ['tenant', 'id', 'name', 'type', 'until'] as const;

type Signed = Readonly<Record<typeof names[number], string>>;

const bytesOf = (text: string) => new TextEncoder().encode(text);
const signedBytes = (values: Signed) => bytesOf(JSON.stringify(names.map((name) => values[name])));

/**
 * The addresses of files whose place has none of its own: each names a file of a tenant until a
 * time, signed, so that who has one may read that file alone, and nobody makes one.
 */
class SignedAddresses {
  readonly #url: string;
  readonly #lifetime: Temporal.Duration;
  readonly #clock: () => Temporal.Instant;
  readonly #key: Promise<CryptoKey>;

  constructor({
    url,
    secret,
    urlLifetime = Temporal.Duration.from({ hours: 1 }),
    clock = Temporal.Now.instant,
  }: AddressOptions) {
    if (secret.length < MIN_SECRET_LENGTH) {
      throw new RangeError(`The secret has at least ${MIN_SECRET_LENGTH} characters.`);
    }

    if (urlLifetime.sign <= 0) {
      throw new RangeError('An address works for a while: `urlLifetime` is more than nothing.');
    }

    this.#url = url;
    this.#lifetime = urlLifetime;
    this.#clock = clock;
    this.#key = crypto.subtle.importKey('raw', bytesOf(secret), { name: 'HMAC', hash: 'SHA-256' }, false, [
      'sign',
      'verify',
    ]);
  }

  async of(tenant: string, { id, name, type }: AddressedFile): Promise<string> {
    const until = this.#clock().toZonedDateTimeISO('UTC').add(this.#lifetime).epochMilliseconds;
    // As an address has them: no half of a character.
    const values: Signed = {
      tenant: tenant.toWellFormed(),
      id: id.toWellFormed(),
      name: name.toWellFormed(),
      type: type.toWellFormed(),
      until: String(until),
    };
    const signature = await crypto.subtle.sign('HMAC', await this.#key, signedBytes(values));

    return `${this.#url}?${new URLSearchParams({ ...values, signature: new Uint8Array(signature).toHex() })}`;
  }

  /** The file of an address; `undefined` for one that is not signed so, or no longer works. */
  async read(url: string): Promise<SignedFile | undefined> {
    const { searchParams } = new URL(url);
    const values = Object.fromEntries(names.map((name) => [name, searchParams.get(name) ?? ''])) as Signed;
    const signature = searchParams.get('signature') ?? '';

    if (
      !/^[\da-f]{64}$/.test(signature)
      || !await crypto.subtle.verify('HMAC', await this.#key, Uint8Array.fromHex(signature), signedBytes(values))
    ) {
      return undefined;
    }

    const { tenant, id, name, type, until } = values;
    const secondsLeft = Math.floor((Number(until) - this.#clock().epochMilliseconds) / 1000);

    return secondsLeft < 0 ? undefined : { tenant, id, name, type, secondsLeft };
  }
}

import type { FileStoresByTenant } from '../engine/index.js';

export type { S3Credentials, S3Files, S3FilesOptions };

type S3Credentials = {
  readonly accessKeyId: string;
  readonly secretAccessKey: string;
  /** Of credentials that end by themselves (a role's). An address ends with them, too. */
  readonly sessionToken?: string;
};

type S3FilesOptions = {
  /** The storage's address: `https://s3.eu-central-1.amazonaws.com`, or another provider's. */
  readonly endpoint: string;
  /** As the storage names it: `eu-central-1`; many others take `us-east-1` or `auto`. */
  readonly region: string;
  /** The bucket of the contents, not open to the public. It is there already. */
  readonly bucket: string;
  /**
   * Who may read, write and delete in the bucket, and list it (`s3:ListBucket`): without that, the
   * storage does not say that a file is not there. A function is asked for each request.
   */
  readonly credentials: S3Credentials | (() => S3Credentials | Promise<S3Credentials>);
  /** How long a file's address works: an hour by default, seven days at most. */
  readonly urlLifetime?: Temporal.Duration;
  /** What time it is: the computer's clock by default; a test gives its own. */
  readonly clock?: () => Temporal.Instant;
};

/** The files of all tenants in one bucket. */
type S3Files = {
  /** A tenant's file store, for its backend. */
  readonly storeOf: FileStoresByTenant;
};

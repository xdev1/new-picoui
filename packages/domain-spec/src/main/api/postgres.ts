import type { UpgradeStep } from './upgrade.js';

export type { PostgresClient, PostgresPool, PostgresStoreOptions, PostgresUpgradeOptions };

/** A connection of a pool, as `pg` has it. */
type PostgresClient = {
  query(text: string, values?: unknown[]): Promise<{ readonly rows: readonly unknown[] }>;
  /** Gives it back to the pool; `true`: it is broken, the pool closes it. */
  release(destroy?: boolean): void;
  on(event: 'error', listener: (error: Error) => void): unknown;
  off(event: 'error', listener: (error: Error) => void): unknown;
};

/** The app's own pool of connections: a `Pool` of `pg`, or what has the same form. */
type PostgresPool = {
  connect(): Promise<PostgresClient>;
};

type PostgresPlace = {
  /** Where the tables are: `public` by default. */
  readonly schema?: string;
};

type PostgresStoreOptions = PostgresPlace & {
  /** Whose rows these are: any text that is not empty. An app without tenants gives always the same. */
  readonly tenant: string;
};

type PostgresUpgradeOptions = PostgresPlace & {
  /** What became of the entities and fields that the domain no longer has (`rename()`, `drop()`). */
  readonly steps?: readonly UpgradeStep[];
  /** Whose order the texts have, every tenant's: `en` by default. */
  readonly locale?: string;
};

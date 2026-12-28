import type { AnyEntity, RecordRights } from './entity.js';

export type { InMemoryFilesOptions, InMemoryOptions, SeedRecords };

/** An entity's first records (`seed()`). */
type SeedRecords = {
  readonly entity: AnyEntity;
  readonly records: readonly (Readonly<Record<string, unknown>> & { readonly id?: string })[];
};

/** The options of `inMemoryProvider()`. */
type InMemoryOptions = {
  readonly seed?: readonly SeedRecords[];
  /** The rights of a record (every right without it). */
  readonly can?: (entity: AnyEntity, record: Readonly<Record<string, unknown>>) => RecordRights;
  /** Whether the user may create records of an entity (yes without it). */
  readonly canCreate?: (entity: AnyEntity) => boolean;
  /** Each call waits this long (milliseconds), like a server; `0` by default. */
  readonly delay?: number;
};

/** The options of `inMemoryFiles()`. */
type InMemoryFilesOptions = {
  /** The name of who uploads. */
  readonly user?: string;
  /** How long an upload takes at least (milliseconds), with its progress; `0` by default. */
  readonly delay?: number;
};

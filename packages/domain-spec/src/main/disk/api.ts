import type { FileStoresByTenant } from '../engine/index.js';
import type { AddressOptions } from '../serving/signed-addresses.js';

export type { DiskFiles, DiskFilesOptions };

type DiskFilesOptions = AddressOptions & {
  /** The folder of the contents, the app's alone; made where it is not there. */
  readonly folder: string;
};

/** The files of all tenants in one folder. */
type DiskFiles = {
  /** A tenant's file store, for its backend. */
  readonly storeOf: FileStoresByTenant;
  /**
   * Answers a browser at a file's address: for the app's server, a route for all tenants. It asks
   * for no login: an address is only given to who may read the file, and works for a while.
   */
  serve(request: Request): Promise<Response>;
};

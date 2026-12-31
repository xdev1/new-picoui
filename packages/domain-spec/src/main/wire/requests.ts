import type { WriteError } from '../api/index.js';
import type { Json } from './codec.js';

export type { WireRequest, WireResponse, WireSend };

/** What one end asks of the other, as JSON: one of the data provider's functions with what it takes. */
type WireRequest =
  | { readonly call: 'about' }
  | { readonly call: 'find'; readonly entity: string; readonly query?: Json }
  | { readonly call: 'get'; readonly entity: string; readonly id: string; readonly include?: Json }
  | { readonly call: 'choices'; readonly entity: string; readonly field: string; readonly query: Json }
  | { readonly call: 'create'; readonly entity: string; readonly values: Json }
  | {
    readonly call: 'update';
    readonly entity: string;
    readonly id: string;
    readonly changes: Json;
    readonly version?: string;
  }
  | { readonly call: 'remove'; readonly entity: string; readonly ids: readonly string[] }
  | { readonly call: 'move'; readonly entity: string; readonly id: string; readonly to: Json }
  | {
    readonly call: 'run';
    readonly entity: string;
    readonly action: string;
    /** One record or several; none for an action of the entity as a whole. */
    readonly ids?: string | readonly string[];
    readonly params?: Json;
  };

/** The answer, as JSON: what the function gives, or why it was refused. */
type WireResponse =
  | { readonly ok: true; readonly value?: unknown }
  | { readonly ok: false; readonly error: WriteError };

/** How a request gets to the backend and its answer back: the app's (HTTP, a worker, a test). */
type WireSend = (request: WireRequest) => Promise<WireResponse>;

// The entry `domain-spec/wire`: the data provider's calls as JSON, and its two ends. No view imports the engine's.

export type { DomainJson } from '../api/index.js';
export { QueryError } from '../reading/check-condition.js';
export { answer } from './answer.js';
export type { Json } from './codec.js';
export { WireError } from './codec.js';
export { DOMAIN_FORMAT, domainToJson } from './domain-json.js';
export { remoteData } from './remote-data.js';
export type { WireRequest, WireResponse, WireSend } from './requests.js';

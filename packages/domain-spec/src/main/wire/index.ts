// The entry `domain-spec/wire`: the data provider's calls as JSON, and its two ends. No view imports the engine's.

export { answer } from './answer.js';
export type { Json } from './codec.js';
export { WireError } from './codec.js';
export { domainToJson } from './domain-json.js';
export { remoteData } from './remote-data.js';
export type { WireRequest, WireResponse, WireSend } from './requests.js';

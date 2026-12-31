// The entry `domain-spec/supabase`: a store and the files in Supabase, by the app's client, and the SQL that
// installs and upgrades their tables and policies. The only entry with a library.
export type { FilesOptions } from './files.js';
export { supabaseFiles } from './files.js';
export type { DatabaseUser } from './policies.js';
export { supabaseStore } from './store.js';
export type { SupabaseOptions } from './tables.js';
export type { Upgrade, UpgradeOptions } from './upgrade.js';
export { supabaseUpgrade } from './upgrade.js';

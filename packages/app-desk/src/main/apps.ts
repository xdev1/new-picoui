import type { SupabaseClient } from '@supabase/supabase-js';

import { supabase } from './supabase.js';
import type { Tenant } from './tenants.js';

export type { AppFiles, AppHost, AppManifest, AppRecord, CatalogApp, ShellHost };
export { client, loadAppModule, loadCatalog, messageOf, registerApp, removeApp, rowsOf };

/** What an app's module says of itself (its export `manifest`). */
type AppManifest = {
  /** Its part of the URL: lower case letters, digits and hyphens. */
  id: string;
  name: string;
  description?: string;
  /** A CSS image (`url(…)` of an SVG). */
  icon?: string;
  /** The ids of the apps it needs: installed with it, and not uninstalled while it is. */
  dependencies?: readonly string[];
};

/** A row of the table `apps`: what the shell shows of an app, and the URL of its module. */
type AppRecord = {
  id: string;
  name: string;
  description: string;
  icon: string;
  module: string;
  /** Whether its module exports `admin`, its element for a tenant's administration. */
  admin: boolean;
};

/** An app of the catalog, as the operators registered it. */
type CatalogApp = AppRecord & {
  /** The ids of the apps it needs. */
  dependencies: readonly string[];
};

/** What the shell gives an app's element, as its property `host`, before it is connected. */
type AppHost = {
  supabase: SupabaseClient;
  user: {
    id: string;
    name: string;
    email: string;
    /** The URL of the user's picture; `''`: none. */
    picture: string;
  };
  /** The tenant the app runs for: every row of the app's tables has its `id` as `tenant_id`. */
  tenant: Tenant;
  /** The user's groups in the tenant; the tenant's others are in the table `groups`. */
  groups: readonly { id: string; name: string }[];
  /** The locale of the user's formats (`de-CH`), for the app's dates and numbers. */
  locale: string;
  /** The time zone the user reads times in (`Europe/Berlin`). */
  timeZone: string;
  /** The app's file contents for the tenant, kept by the shell and removed when the app is uninstalled. */
  files: AppFiles;
};

/** What of an app's host is the same for every app of a tenant. */
type ShellHost = Omit<AppHost, 'files'>;

/**
 * An app's file contents for a tenant, each under a key of the app's choice (letters, digits, `.`, `-`, `_`): e.g. the
 * id of the app's row that describes the file.
 */
type AppFiles = {
  /** Stores a new file; a key that is taken is an error. */
  upload(key: string, content: Blob): Promise<void>;
  download(key: string): Promise<Blob>;
  remove(keys: readonly string[]): Promise<void>;
};

type AppModule = {
  manifest: AppManifest;
  element: CustomElementConstructor;
  /** Its element for a tenant's administration, with the same `host`; shown to the tenant's administrators. */
  admin?: CustomElementConstructor;
};

/** The first segments of a tenant's own paths that are the shell's, so no app's id. */
const reservedIds: readonly string[] = ['desk'];

function client(): SupabaseClient {
  if (!supabase) {
    throw new Error('No Supabase instance.');
  }

  return supabase;
}

/** The rows of a query's answer; its error thrown. */
function rowsOf<Row>(answer: { data: Row | null; error: { message: string } | null }): Row {
  if (answer.error || answer.data === null) {
    throw new Error(answer.error?.message ?? 'No answer.');
  }

  return answer.data;
}

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

async function loadCatalog(): Promise<CatalogApp[]> {
  const [apps, dependencies] = await Promise.all([
    client().from('apps').select('id, name, description, icon, module, admin').order('name'),
    client().from('app_dependencies').select('app_id, depends_on'),
  ]);

  const needed = Map.groupBy(rowsOf(dependencies), (row) => row.app_id as string);

  return rowsOf(apps).map((app) => ({
    ...app,
    dependencies: (needed.get(app.id) ?? []).map((row) => row.depends_on as string),
  }));
}

/** An app's module by its URL: what it exports, checked. */
async function loadAppModule(url: string): Promise<AppModule> {
  // As a whole URL: the browser loads the file as it is. Vite's development server would take a path for a module of
  // the shell's source, and refuse a file of `public/`.
  const module: Partial<AppModule> = await import(/* @vite-ignore */ new URL(url, location.href).href);
  const { manifest, element, admin } = module;

  if (typeof manifest?.id !== 'string' || typeof manifest.name !== 'string') {
    throw new Error('The module exports no `manifest` with an `id` and a `name`.');
  }

  if (typeof element !== 'function') {
    throw new Error('The module exports no `element`, a custom element class.');
  }

  if (admin !== undefined && typeof admin !== 'function') {
    throw new Error('The module\'s `admin` is no custom element class.');
  }

  return { manifest, element, ...(admin ? { admin } : {}) };
}

/** Registers the app of a module in the catalog: the module's manifest becomes a row of the table. */
async function registerApp(url: string): Promise<void> {
  const resolved = new URL(url, location.href);

  // A module of the shell's own origin is kept without it: the same row works wherever the shell is served.
  const module = resolved.origin === location.origin ? resolved.pathname + resolved.search : resolved.href;
  const { manifest, admin } = await loadAppModule(module);

  if (!/^[a-z][a-z0-9-]*$/.test(manifest.id) || reservedIds.includes(manifest.id)) {
    throw new Error(`"${manifest.id}" cannot be an app's id.`);
  }

  const { error } = await client().rpc('register_app', {
    id: manifest.id,
    name: manifest.name,
    description: manifest.description ?? '',
    icon: manifest.icon ?? '',
    module,
    dependencies: manifest.dependencies ?? [],
    admin: admin !== undefined,
  });

  if (error) {
    // 23505: Postgres' unique violation.
    throw new Error(error.code === '23505' ? `An app "${manifest.id}" is registered already.` : error.message);
  }
}

/** Takes an app out of the catalog, and so out of every tenant, with their data of it. */
async function removeApp(id: string): Promise<void> {
  const { error } = await client().from('apps').delete().eq('id', id);

  if (error) {
    // 23503: Postgres' foreign key violation, here of an app that needs this one.
    throw new Error(error.code === '23503' ? 'Another app of the catalog needs it.' : error.message);
  }
}

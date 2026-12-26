import type { AppHost } from '../../src/main/apps.js';

export type { OfficeLook, OfficePort, OfficeSession, OfficeSettings };
export { officeOf };

/** A tenant's document server, as its administrators set it. */
type OfficeSettings = {
  /** The document server's address as the browser reaches it (`https://office.example.com`); `''`: none yet. */
  server: string;
  /** Whether the server's secret is set; the secret itself is given to nobody. */
  hasSecret: boolean;
  /** Whether the editor has its own chat between a document's editors. */
  chat: boolean;
};

/** What the editor takes from the user's settings, when a document is opened. */
type OfficeLook = {
  /** The editor's language (`de`). */
  language: string;
  /** The locale of the editor's formats (`de-CH`). */
  locale: string;
  /** Whether the app is shown in a dark color scheme. */
  dark: boolean;
};

/** A file of Files opened in the editor. */
type OfficeSession = {
  /** The document server's address, from which the editor's script is loaded. */
  server: string;
  /** The file's name. */
  title: string;
  /** The editor's configuration, signed for the document server: passed on to it as it is. */
  config: Readonly<Record<string, unknown>>;
};

/** A tenant's documents in the editor of a Euro-Office document server. */
type OfficePort = {
  settings(): Promise<OfficeSettings>;
  /** Sets them, by an administrator; a `null` secret keeps the one there is. */
  saveSettings(settings: Pick<OfficeSettings, 'server' | 'chat'>, secret: string | null): Promise<void>;
  /** Opens a file of Files' own storage, by its id there; refused without a document server or without the file. */
  open(fileId: string, look: OfficeLook): Promise<OfficeSession>;
};

/** The tenant's Office on the backend the app runs on: only its adapter is loaded. */
async function officeOf({ backend, tenant }: Pick<AppHost, 'backend' | 'tenant'>): Promise<OfficePort> {
  return backend.kind === 'supabase'
    ? (await import('./infra/supabase.js')).officeOf(backend.client, tenant.id)
    : (await import('./infra/in-memory.js')).officeOf();
}

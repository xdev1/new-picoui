import type { AppManifest } from 'app-api';
import { manifest as administration } from 'configuration/administration/manifest';
import type { ShellApp } from 'configuration/host';
import { manifest as settings } from 'configuration/settings/manifest';
import { manifest as notes } from 'notes/manifest';
import { manifest as fileCenter } from 'picoui-demo-apps/file-center/manifest';

export type { AppEntry };
export { builtInApps, installedAppsOf, loadInstalledApps };

/** An app the shell knows: built together with it or not, only `load` differs. */
type AppEntry = ShellApp & {
  /** The app's module; not checked yet. */
  readonly load: () => Promise<unknown>;
};

const INSTALLED_APPS_URL = '/apps.json';
const LOAD_TIMEOUT = 5000;

// Paths of the shell's own files and of the server, and the server's own parts below `/api/`.
const reservedIds: readonly string[] = ['api', 'apps', 'assets', 'session', 'settings'];

/** The apps built together with the shell, each a chunk of its own. */
const builtInApps: readonly AppEntry[] = [
  { ...notes, isBuiltIn: true, load: () => import('notes') },
  { ...fileCenter, isBuiltIn: true, load: () => import('picoui-demo-apps/file-center') },
  { ...administration, isBuiltIn: true, load: () => import('configuration/administration') },
  { ...settings, isBuiltIn: true, load: () => import('configuration/settings') },
];

/** The apps with a build of their own. Without their list the shell still has the others. */
async function loadInstalledApps(takenIds: readonly string[]): Promise<readonly AppEntry[]> {
  try {
    const response = await fetch(INSTALLED_APPS_URL, { signal: AbortSignal.timeout(LOAD_TIMEOUT) });

    if (!response.ok) {
      throw new Error(`${INSTALLED_APPS_URL}: ${response.status}`);
    }

    return installedAppsOf(await response.json(), takenIds);
  } catch (error) {
    console.error('The list of the installed apps could not be loaded.', error);

    return [];
  }
}

/** The entries of the list that are valid; any other is left out, with an error in the console. */
function installedAppsOf(list: unknown, takenIds: readonly string[]): readonly AppEntry[] {
  const ids = new Set([...reservedIds, ...takenIds]);
  const apps: AppEntry[] = [];

  for (const entry of Array.isArray(list) ? list as readonly unknown[] : []) {
    if (!isInstalledApp(entry) || ids.has(entry.id)) {
      console.error('This installed app is left out: it is not valid, or its id is taken.', entry);
      continue;
    }

    const { module, ...manifest } = entry;

    ids.add(entry.id);
    apps.push({ ...manifest, isBuiltIn: false, load: () => import(/* @vite-ignore */ module) });
  }

  return apps;
}

function isInstalledApp(entry: unknown): entry is AppManifest & { readonly module: string } {
  if (typeof entry !== 'object' || entry === null) {
    return false;
  }

  const { id, title, description, icon, module, permissions = [] } = entry as Partial<Record<string, unknown>>;

  return isId(id)
    && isAppText(title) && isAppText(description)
    && typeof icon === 'string' && typeof module === 'string'
    && Array.isArray(permissions) && permissions.every(isPermission);
}

const isId = (id: unknown): id is string => typeof id === 'string' && /^[a-z][a-z0-9-]*$/.test(id);

function isPermission(permission: unknown): boolean {
  const { id, label } = (permission ?? {}) as Partial<Record<string, unknown>>;

  return isId(id) && isAppText(label);
}

function isAppText(text: unknown): boolean {
  return typeof text === 'object' && text !== null && 'en' in text
    && Object.values(text).every((each) => typeof each === 'string');
}

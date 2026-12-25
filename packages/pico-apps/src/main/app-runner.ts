import type { App, AppAdministrationHost, AppElement, AppGroup, AppHost } from 'app-api';
import { API_VERSION } from 'app-api';
import { manifest as administration } from 'configuration/administration/manifest';
import type { AdministrationHost, ConfigurationHost, SettingsHost } from 'configuration/host';
import { manifest as settings } from 'configuration/settings/manifest';

import type { AppEntry } from './app-list.js';
import type { Connection } from './connection.js';
import type { LeaveGuards } from './leave-guards.js';
import { basePathOf } from './router.js';
import type { Session } from './session.js';

export type { AppContext };
export { createAppElement, IncompatibleAppError };

/** What the apps' hosts are made of. */
type AppContext = {
  readonly session: Session;
  readonly connection: Connection;
  readonly guards: LeaveGuards;
  /** Leads to a URL, after the question about unsaved changes. */
  readonly open: (href: string) => void;
  /** Those the user may open. */
  readonly apps: readonly AppEntry[];
  readonly allApps: readonly AppEntry[];
};

/** The app was built on another version of `app-api`. */
class IncompatibleAppError extends Error {}

/** Loads an app and makes its element, with its host, not connected yet. */
async function createAppElement(
  { id, load }: AppEntry,
  context: AppContext,
): Promise<AppElement> {
  const { element } = appOf(await load());

  return createElement(`pico-app-${id}`, element, (own) => appHostOf(id, own, context));
}

/** The same for its settings; `undefined`: it has none. */
async function createSettingsElement(
  { id, load }: AppEntry,
  context: AppContext,
): Promise<AppElement | undefined> {
  const app = appOf(await load());

  return app.settings === undefined
    ? undefined
    : createElement(`pico-settings-${id}`, app.settings, (own) => createHost(id, own, context));
}

/** The same for what the administrators set up of it. */
async function createAdministrationElement(
  { id, load }: AppEntry,
  context: AppContext,
): Promise<HTMLElement | undefined> {
  const app = appOf(await load());

  return app.administration === undefined
    ? undefined
    : createElement(`pico-administration-${id}`, app.administration, (own) => administratorHostOf(id, own, context));
}

function administratorHostOf(id: string, element: HTMLElement, context: AppContext): AppAdministrationHost {
  const { connection } = context;

  return Object.assign(createHost(id, element, context), {
    fetch: (path: string, init?: RequestInit) => connection.fetch(`administration/apps/${id}${path}`, init),
    loadGroups: async (): Promise<readonly AppGroup[]> => {
      const response = await connection.fetch('administration/groups');

      if (!response.ok) {
        throw new Error(`The groups: ${response.status}`);
      }

      return (await response.json() as readonly AppGroup[]).map(({ id: groupId, name }) => ({ id: groupId, name }));
    },
  });
}

function createElement<Host extends AppHost, E extends HTMLElement & { host: Host }>(
  tag: string,
  Class: new() => E,
  hostOf: (element: E) => Host,
): E {
  if (customElements.get(tag) === undefined) {
    customElements.define(tag, class extends (Class as new() => HTMLElement) {});
  }

  // By its class, not `document.createElement()`: that one only reports an error of the constructor.
  const element = new (customElements.get(tag) as new() => E)();

  element.host = hostOf(element);

  return element;
}

// The settings and the administration know the other apps.
function appHostOf(id: string, element: AppElement, context: AppContext): AppHost {
  const host = createHost(id, element, context);

  if (id !== settings.id && id !== administration.id) {
    return host;
  }

  // Who administers an app need not be somebody who may open it.
  const known = id === administration.id ? context.allApps : context.apps;
  const apps = known.filter((app) => app.id !== settings.id && app.id !== administration.id);

  // Into the host itself: a copy would have its getters' values of now.
  const withApps: ConfigurationHost = Object.assign(host, { apps });

  return id === settings.id ? settingsHostOf(withApps, context) : administrationHostOf(withApps, context);
}

function administrationHostOf(host: ConfigurationHost, context: AppContext): AdministrationHost {
  return Object.assign(host, {
    createAdministration: async (appId: string) => {
      const app = context.allApps.find(({ id }) => id === appId);

      return app === undefined ? undefined : createAdministrationElement(app, context);
    },
  });
}

function settingsHostOf(host: ConfigurationHost, context: AppContext): SettingsHost {
  return Object.assign(host, {
    createSettings: async (appId: string) => {
      const app = context.apps.find(({ id }) => id === appId);

      return app === undefined ? undefined : createSettingsElement(app, context);
    },
    getAppearance: () => context.session.settings,
    updateAppearance: context.connection.updateSettings,
  });
}

function appOf(module: unknown): App {
  const { app } = module as { app?: Partial<App> };

  if (app?.apiVersion !== undefined && app.apiVersion !== API_VERSION) {
    throw new IncompatibleAppError(`Built on version ${app.apiVersion} of app-api, not ${API_VERSION}.`);
  }

  if (
    app?.apiVersion === undefined || typeof app.element !== 'function'
    || ![app.settings, app.administration].every((part) => ['function', 'undefined'].includes(typeof part))
  ) {
    throw new TypeError('The module exports no `app` made by `defineApp()`.');
  }

  return app as App;
}

function createHost(id: string, element: HTMLElement, { session, connection, guards, open }: AppContext): AppHost {
  return {
    basePath: basePathOf(id),
    get user() {
      return session.user;
    },
    may: (permission) => session.may(id, permission),
    get locale() {
      return session.locale;
    },
    get theme() {
      return session.theme;
    },
    onChange: session.onChange,
    settings: connection.settingsOf(id),
    fetch: (path, init) => connection.fetch(`${id}${path}`, init),
    open,
    guardLeave: (hasChanges) => guards.add(element, hasChanges),
  };
}

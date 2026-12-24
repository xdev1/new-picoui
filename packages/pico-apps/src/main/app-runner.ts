import type { App, AppElement, AppHost } from 'app-api';
import { API_VERSION } from 'app-api';
import { manifest as administration } from 'configuration/administration/manifest';
import type { AdministrationHost, SettingsHost } from 'configuration/host';
import { manifest as settings } from 'configuration/settings/manifest';

import type { AppEntry } from './app-list.js';
import type { Connection } from './connection.js';
import { basePathOf, openUrl } from './router.js';
import type { Session } from './session.js';

export type { AppContext };
export { createAppElement, IncompatibleAppError };

/** What the apps' hosts are made of. */
type AppContext = {
  readonly session: Session;
  readonly connection: Connection;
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

  return createElement(`pico-app-${id}`, element, appHostOf(id, context));
}

/** The same for its settings; `undefined`: it has none. */
async function createSettingsElement(
  { id, load }: AppEntry,
  context: AppContext,
): Promise<AppElement | undefined> {
  const app = appOf(await load());

  return app.settings === undefined
    ? undefined
    : createElement(`pico-settings-${id}`, app.settings, createHost(id, context));
}

function createElement(tag: string, Class: App['element'], host: AppHost): AppElement {
  if (customElements.get(tag) === undefined) {
    customElements.define(tag, class extends Class {});
  }

  // By its class, not `document.createElement()`: that one only reports an error of the constructor.
  const element = new (customElements.get(tag) as App['element'])();

  element.host = host;

  return element;
}

// The settings and the administration know the other apps.
function appHostOf(id: string, context: AppContext): AppHost {
  const host = createHost(id, context);

  if (id !== settings.id && id !== administration.id) {
    return host;
  }

  // Who administers an app need not be somebody who may open it.
  const known = id === administration.id ? context.allApps : context.apps;
  const apps = known.filter((app) => app.id !== settings.id && app.id !== administration.id);

  // Into the host itself: a copy would have its getters' values of now.
  const withApps: AdministrationHost = Object.assign(host, { apps });

  return id === settings.id ? settingsHostOf(withApps, context) : withApps;
}

function settingsHostOf(host: AdministrationHost, context: AppContext): SettingsHost {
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
    || !['function', 'undefined'].includes(typeof app.settings)
  ) {
    throw new TypeError('The module exports no `app` made by `defineApp()`.');
  }

  return app as App;
}

function createHost(id: string, { session, connection }: AppContext): AppHost {
  return {
    basePath: basePathOf(id),
    get user() {
      return session.user;
    },
    get locale() {
      return session.locale;
    },
    get theme() {
      return session.theme;
    },
    onChange: session.onChange,
    settings: connection.settingsOf(id),
    fetch: (path, init) => connection.fetch(`${id}${path}`, init),
    open: openUrl,
  };
}

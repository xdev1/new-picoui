import type { NavTreeItem, TopBarAction } from 'picoui';
import 'picoui/cockpit';
import 'picoui/status-view';

import { manifest as administration } from 'configuration/administration/manifest';
import { manifest as settings } from 'configuration/settings/manifest';

import type { AppEntry } from './app-list.js';
import { createAppElement, IncompatibleAppError } from './app-runner.js';
import type { Connection } from './connection.js';
import type { Translate } from './i18n.js';
import { textIn, translateIn } from './i18n.js';
import { icons, maskOf } from './icons.js';
import { appIdOf, basePathOf, openUrl } from './router.js';
import type { Session } from './session.js';

export { startShell };

const NAME = 'pico:apps';
const START_PATH = '/';
const SETTINGS_PATH = `${basePathOf(settings.id)}/appearance`;

// A load that is faster shows no note, which would only flash.
const LOADING_DELAY = 300;

// Shows a status in place of an app; called again when the language changes.
type StatusRenderer = (t: Translate) => HTMLElement;

type ShellConfig = {
  /** The provider of the theme and the texts, which gets the shell. */
  readonly container: HTMLElement;
  /** Of a signed-in user. */
  readonly session: Session;
  readonly connection: Connection;
  /** Also those the user may not open. */
  readonly allApps: readonly AppEntry[];
};

/** The shell: the cockpit with the apps as its items, and the app the URL names, one at a time. */
function startShell({ container, session, connection, allApps }: ShellConfig): void {
  const apps = allApps.filter(({ id }) => session.mayOpen(id));
  const cockpit = document.createElement('ui-cockpit');

  // The app that is shown or loaded; another value ends the load before.
  let shown: { readonly id: string } | undefined;
  let renderStatus: StatusRenderer | undefined;

  const showStatus = (render: StatusRenderer) => {
    renderStatus = render;
    cockpit.replaceChildren(render(translateIn(session.locale)));
  };

  const signOut = async () => {
    // The app's end: it saves what is left, which `signOut()` waits for.
    shown = undefined;
    showStatus(loadingStatus);
    await connection.signOut();
    location.assign(START_PATH);
  };

  // The texts that are the shell's own; picoui's follow the language by the provider.
  const renderTexts = () => {
    const { locale } = session;
    const t = translateIn(locale);
    const app = apps.find(({ id }) => id === shown?.id);

    cockpit.items = apps.filter(({ id }) => id !== settings.id && id !== administration.id).map((each) =>
      itemOf(each, locale)
    );
    cockpit.actions = [settingsActionOf(session)];
    cockpit.userMenu = [{ label: t('signOut'), icon: icons.signOut, onSelect: () => void signOut() }];
    document.title = app === undefined ? NAME : `${textIn(locale, app.title)} – ${NAME}`;

    if (renderStatus !== undefined) {
      showStatus(renderStatus);
    }
  };

  const showApp = async (id: string) => {
    const current = { id };
    const app = apps.find((each) => each.id === id);

    shown = current;
    renderStatus = undefined;
    cockpit.replaceChildren();
    cockpit.active = id;
    renderTexts();

    if (id === '') {
      return;
    }

    if (app === undefined) {
      showStatus(notFoundStatus);
      return;
    }

    const loading = setTimeout(() => {
      if (shown === current) {
        showStatus(loadingStatus);
      }
    }, LOADING_DELAY);

    try {
      const element = await createAppElement(app, { session, connection, apps, allApps });

      if (shown === current) {
        renderStatus = undefined;
        element.classList.add('shell__app');
        cockpit.replaceChildren(element);
      }
    } catch (error) {
      console.error(`The app "${id}" could not be started.`, error);

      if (shown === current) {
        showStatus(failedStatus(app, session, error));
      }
    } finally {
      clearTimeout(loading);
    }
  };

  // Within an app the URL is the app's: only another app is the shell's concern.
  const followUrl = () => {
    const id = appIdOf(location.pathname);

    if (id !== shown?.id) {
      void showApp(id);
    }
  };

  cockpit.className = 'shell';
  cockpit.headline = NAME;
  cockpit.startPage = true;
  cockpit.startHref = START_PATH;
  cockpit.user = { ...session.user, pinned: true };

  cockpit.addEventListener('navigate', (event) => {
    // Not one of an element in an app.
    if (event.target === cockpit) {
      event.preventDefault();
      openUrl(event.detail.href);
    }
  });

  session.onChange(renderTexts);
  window.addEventListener('popstate', followUrl);

  container.append(cockpit);
  followUrl();
}

// The gear: the settings and the administration, which are not among the apps. With one of them it needs no menu.
function settingsActionOf(session: Session): TopBarAction {
  const { locale } = session;
  const toSettings = {
    label: textIn(locale, settings.title),
    icon: maskOf(settings.icon),
    onSelect: () => openUrl(SETTINGS_PATH),
  };

  const action = { ...toSettings, id: settings.id, pinned: true };

  if (!session.mayOpen(administration.id)) {
    return action;
  }

  const toAdministration = {
    label: textIn(locale, administration.title),
    icon: maskOf(administration.icon),
    onSelect: () => openUrl(basePathOf(administration.id)),
  };

  return { ...action, menu: [toSettings, toAdministration] };
}

function itemOf({ id, title, description, icon }: AppEntry, locale: string): NavTreeItem {
  return {
    id,
    label: textIn(locale, title),
    description: textIn(locale, description),
    icon: maskOf(icon),
    href: basePathOf(id),
  };
}

const loadingStatus: StatusRenderer = (t) =>
  Object.assign(document.createElement('ui-status-view'), { heading: t('loading') });

const notFoundStatus: StatusRenderer = (t) => {
  const status = Object.assign(
    document.createElement('ui-status-view'),
    {
      kind: 'not-found',
      heading: t('appNotFound'),
      message: t('appNotFoundMessage'),
      actionLabel: t('toStart'),
    } as const,
  );

  status.addEventListener('action', () => openUrl(START_PATH));

  return status;
};

function failedStatus(app: AppEntry, session: Session, error: unknown): StatusRenderer {
  const isIncompatible = error instanceof IncompatibleAppError;

  return (t) => {
    const status = Object.assign(
      document.createElement('ui-status-view'),
      {
        kind: 'error',
        heading: t(isIncompatible ? 'incompatible' : 'loadFailed', { app: textIn(session.locale, app.title) }),
        message: t(isIncompatible ? 'incompatibleMessage' : 'loadFailedMessage'),
        actionLabel: isIncompatible ? '' : t('retry'),
      } as const,
    );

    // Not `load()` again: a browser keeps a module's failed load as long as the page lives.
    status.addEventListener('action', () => location.reload());

    return status;
  };
}

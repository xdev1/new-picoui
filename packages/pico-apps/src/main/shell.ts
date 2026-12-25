import type { NavTreeItem, QuickSearchItem } from 'picoui';
import { DialogsController } from 'picoui';
import 'picoui/cockpit';
import 'picoui/status-view';

import { manifest as administration, sections } from 'configuration/administration/manifest';
import { manifest as settings } from 'configuration/settings/manifest';

import type { AppEntry } from './app-list.js';
import { createAppElement, IncompatibleAppError } from './app-runner.js';
import { APP_TITLE } from './app-title.js';
import type { Connection } from './connection.js';
import type { Translate } from './i18n.js';
import { textIn, translateIn } from './i18n.js';
import { icons, maskOf } from './icons.js';
import type { LeaveGuards } from './leave-guards.js';
import { appIdOf, basePathOf, openUrl } from './router.js';
import { createSearch } from './search.js';
import type { Session } from './session.js';

export { startShell };

const START_PATH = '/';
const SETTINGS_PATH = `${basePathOf(settings.id)}/appearance`;
const PROFILE_PATH = `${basePathOf(settings.id)}/personal/profile`;

// Where the cockpit is in its narrow layout: it is as wide as the window.
const NARROW = '(width < 720px)';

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
  readonly guards: LeaveGuards;
  /** Also those the user may not open. */
  readonly allApps: readonly AppEntry[];
};

/** The shell: the cockpit with the apps as its items, and the app the URL names, one at a time. */
function startShell({ container, session, connection, guards, allApps }: ShellConfig): void {
  const apps = allApps.filter(({ id }) => session.mayOpen(id));
  // Those of the menu "Apps" and the taskbar. The settings and the administration have places of their own.
  const listedApps = apps.filter(({ id }) => id !== settings.id && id !== administration.id);
  const cockpit = document.createElement('ui-cockpit');
  const dialogs = new DialogsController(cockpit);

  // The app that is shown or loaded; another value ends the load before.
  let shown: { readonly id: string } | undefined;
  let renderStatus: StatusRenderer | undefined;

  // The taskbar: the apps opened since the page was loaded, in that order.
  let tasks: readonly string[] = [];

  // The shown app's last entry in the browser's history: the way back to it from another app's URL.
  let entryKey = '';
  // `asking`: the user is asked whether to leave the app; `returning`: they stay, and the history goes back to it.
  let leaving: 'no' | 'asking' | 'returning' = 'no';

  const narrow = matchMedia(NARROW);

  // In place of what the cockpit shows; the search box is a child of it too.
  const setContent = (...content: readonly HTMLElement[]) => {
    [...cockpit.children].filter((child) => child !== search.box).forEach((child) => child.remove());
    cockpit.append(...content);
  };

  // A box in the bar, an icon in the head line of a narrow window.
  const placeSearch = () => {
    cockpit.actions = narrow.matches ? [search.action] : [];

    if (narrow.matches) {
      search.box.remove();
    } else if (!search.box.isConnected) {
      cockpit.append(search.box);
    }
  };

  const showStatus = (render: StatusRenderer) => {
    renderStatus = render;
    setContent(render(translateIn(session.locale)));
  };

  // Whether the user may leave the shown app: at once, or once they gave their changes up.
  const mayLeave = async (): Promise<boolean> => {
    if (leaving !== 'no') {
      return false;
    }

    if (!guards.hasChanges()) {
      return true;
    }

    const t = translateIn(session.locale);

    leaving = 'asking';

    const answer = await dialogs.confirm({
      critical: true,
      title: t('leaveTitle'),
      content: t('leaveMessage'),
      buttons: { confirm: t('leaveDiscard'), cancel: t('leaveKeep') },
    });

    leaving = 'no';

    if (!answer.canceled) {
      guards.clear();
      return true;
    }

    if (navigation.currentEntry?.key !== entryKey) {
      leaving = 'returning';

      navigation.traverseTo(entryKey).committed?.catch(() => {
        // The entry is gone: what the URL names now.
        leaving = 'no';
        void showApp(appIdOf(location.pathname));
      });
    }

    return false;
  };

  const open = async (href: string) => {
    const { origin, pathname } = new URL(href, location.href);
    const isOther = origin === location.origin && appIdOf(pathname) !== shown?.id;

    // Without a question at once: an app may use it as its router. Before another site's page the browser asks.
    if (isOther && guards.hasChanges() && !(await mayLeave())) {
      return;
    }

    openUrl(href);
    followUrl();
  };

  const search = createSearch((href) => void open(href));

  const setTasks = (ids: readonly string[]) => {
    tasks = ids;
    cockpit.open = ids;
  };

  // The shown app gives way to the next task, else the one before, else the start page.
  const closeTask = async (id: string) => {
    if (id === shown?.id) {
      if (guards.hasChanges() && !(await mayLeave())) {
        return;
      }

      const index = tasks.indexOf(id);
      const next = tasks[index + 1] ?? tasks[index - 1];

      openUrl(next === undefined ? START_PATH : basePathOf(next));
      followUrl();
    }

    setTasks(tasks.filter((each) => each !== id));
  };

  const signOut = async () => {
    if (!(await mayLeave())) {
      return;
    }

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

    const items = [
      ...listedApps.map((each) => itemOf(each, locale)),
      ...(session.mayOpen(administration.id) ? administrationItemsOf(locale) : []),
    ];

    cockpit.subheadline = t('subheadline');
    cockpit.items = items;
    search.update([...items, ...settingsItemsOf(locale)], t);
    placeSearch();
    cockpit.groups = [
      { name: t('apps'), icon: icons.apps },
      { name: textIn(locale, administration.title), icon: maskOf(administration.icon) },
    ];
    // A section each: a line between them.
    cockpit.userMenu = [
      {
        items: [
          { label: t('profile'), icon: icons.profile, onSelect: () => void open(PROFILE_PATH) },
          {
            label: textIn(locale, settings.title),
            icon: maskOf(settings.icon),
            onSelect: () => void open(SETTINGS_PATH),
          },
        ],
      },
      { items: [{ label: t('signOut'), icon: icons.signOut, onSelect: () => void signOut() }] },
    ];
    document.title = app === undefined ? APP_TITLE : `${textIn(locale, app.title)} – ${APP_TITLE}`;

    if (renderStatus !== undefined) {
      showStatus(renderStatus);
    }
  };

  const showApp = async (id: string) => {
    const current = { id };
    const app = apps.find((each) => each.id === id);

    shown = current;
    entryKey = navigation.currentEntry?.key ?? '';
    renderStatus = undefined;
    setContent();
    cockpit.active = itemIdOf(location.pathname);
    renderTexts();

    if (listedApps.some((item) => item.id === id) && !tasks.includes(id)) {
      setTasks([...tasks, id]);
    }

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
      const element = await createAppElement(app, { session, connection, guards, open, apps, allApps });

      if (shown === current) {
        renderStatus = undefined;
        element.classList.add('shell__app');
        setContent(element);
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

  // The browser has changed the URL already. While the app stays, its router does not learn of another app's URL: this
  // listener is the first on the window, before any app's.
  const onPopState = (event: PopStateEvent) => {
    if (leaving !== 'no') {
      event.stopImmediatePropagation();

      if (leaving === 'returning') {
        leaving = 'no';
      }

      return;
    }

    if (appIdOf(location.pathname) === shown?.id || !guards.hasChanges()) {
      followUrl();
      return;
    }

    event.stopImmediatePropagation();

    void mayLeave().then((isLeft) => {
      if (isLeft) {
        // Also when the user went on to the same app meanwhile: it starts anew, without the changes.
        void showApp(appIdOf(location.pathname));
      }
    });
  };

  cockpit.className = 'shell';
  cockpit.headline = APP_TITLE;
  cockpit.startPage = true;
  cockpit.startHref = START_PATH;
  cockpit.user = {
    ...session.user,
    ...(session.email === '' ? {} : { detail: session.email }),
    pinned: true,
  };

  cockpit.addEventListener('navigate', (event) => {
    // Not one of an element in an app.
    if (event.target === cockpit) {
      event.preventDefault();
      void open(event.detail.href);
    }
  });

  cockpit.addEventListener('close', (event) => {
    if (event.target === cockpit) {
      void closeTask(event.detail.id);
    }
  });

  session.onChange(renderTexts);
  narrow.addEventListener('change', placeSearch);
  window.addEventListener('popstate', onPopState);

  // A step within the shown app, also one of its own router.
  navigation.addEventListener('currententrychange', () => {
    if (leaving === 'no' && appIdOf(location.pathname) === shown?.id) {
      entryKey = navigation.currentEntry?.key ?? '';
      cockpit.active = itemIdOf(location.pathname);
    }
  });

  // The search after the apps: one of them with the same key comes first.
  container.append(cockpit, search.element);
  followUrl();
}

// The item of the navigation a path belongs to: an app, or a subject of the administration (without one its first).
function itemIdOf(path: string): string {
  const id = appIdOf(path);

  return id === administration.id ? `${id}/${path.split('/')[2] || Object.keys(sections)[0]}` : id;
}

function administrationItemsOf(locale: string): readonly NavTreeItem[] {
  return Object.entries(sections).map(([section, { title, description, icon }]) => ({
    id: `${administration.id}/${section}`,
    label: textIn(locale, title),
    description: textIn(locale, description),
    icon,
    group: textIn(locale, administration.title),
    href: `${basePathOf(administration.id)}/${section}`,
  }));
}

// What the search finds beside the navigation: the entries of the user's menu.
function settingsItemsOf(locale: string): readonly QuickSearchItem[] {
  const title = textIn(locale, settings.title);

  return [
    { id: 'profile', label: translateIn(locale)('profile'), icon: icons.profile, href: PROFILE_PATH, group: title },
    { id: 'appearance', label: title, icon: maskOf(settings.icon), href: SETTINGS_PATH, group: title },
  ];
}

function itemOf({ id, title, description, icon }: AppEntry, locale: string): NavTreeItem {
  return {
    id,
    label: textIn(locale, title),
    description: textIn(locale, description),
    icon: maskOf(icon),
    group: translateIn(locale)('apps'),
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

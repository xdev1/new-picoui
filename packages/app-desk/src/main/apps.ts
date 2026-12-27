import type { SupabaseClient } from '@supabase/supabase-js';

import type { CatalogPort, NewAppRecord } from './ports.js';
import type { Tenant } from './tenants.js';

export type {
  AppAction,
  AppBackend,
  AppEvent,
  AppEvents,
  AppFiles,
  AppHost,
  AppManifest,
  AppModule,
  AppRecord,
  AppRoute,
  CatalogApp,
  DashboardCard,
  DashboardContent,
  FileHandler,
  FileOpener,
  ShellHost,
};
export { appRecordOf, loadAppModule, messageOf, moduleOf, registerShellApps, shellApps };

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
  /** The kinds of files it opens, for the apps that have files (see `AppHost.fileHandlers`). */
  fileHandlers?: readonly FileHandler[];
};

/**
 * A kind of files an app opens. The shell leads to the app's route `file/<the file's id>` then: the id is the
 * one of the app that has the file, which this app reads through it (its `dependencies`).
 */
type FileHandler = {
  /** The ends of the files' names, in lower case, without the dot: `docx`. */
  extensions: readonly string[];
  /** What opening is called there: `Edit in Office`. */
  label: string;
};

/** An installed app that opens a kind of files, as an app with files offers it. */
type FileOpener = {
  /** The id of the app that opens. */
  app: string;
  label: string;
  /** The app's icon, a CSS image; `''`: none. */
  icon: string;
  /** Whether it opens a file of that name. */
  opens(name: string): boolean;
  /** Shows the file in that app. */
  open(fileId: string): void;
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
  /** The kinds of files it opens. */
  fileHandlers: readonly FileHandler[];
};

/** An app of the catalog, as it was registered. */
type CatalogApp = AppRecord & {
  /** The ids of the apps it needs. */
  dependencies: readonly string[];
};

/** What the shell gives an app's element, as its property `host`, before it is connected. */
type AppHost = {
  /** What the app keeps its data on: the app has an adapter of its own ports for each kind. */
  backend: AppBackend;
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
  /** The language of the user's texts (`en`, `de`), for what an app shows that has its own languages. */
  language: string;
  /** The locale of the user's formats (`de-CH`), for the app's dates and numbers. */
  locale: string;
  /** The time zone the user reads times in (`Europe/Berlin`). */
  timeZone: string;
  /** The app's file contents for the tenant, kept by the shell and removed when the app is uninstalled. */
  files: AppFiles;
  /** The tenant's events: what the app tells of, and what it hears of other apps. */
  events: AppEvents;
  /**
   * The other installed apps that open files, each with the kinds it opens (their manifests' `fileHandlers`), of
   * those the user may use. For an app that has files: it offers them for a file, and knows none of these apps.
   */
  fileHandlers(): readonly FileOpener[];
  /** Where the user is in the app, as a part of the page's URL: a link, a reload and Back lead there again. */
  route: AppRoute;
  /**
   * Closes the app, as the close button of its task in the taskbar does; left out where the app is no task to
   * close. An app shows a close button only with it (the app frame's `closable`).
   */
  close?: () => void;
};

/**
 * The backend an app runs on, by its kind: a Supabase instance with the page's client, or the page's memory, where
 * the app keeps its data itself and it is gone with the page.
 */
type AppBackend = { kind: 'supabase'; client: SupabaseClient } | { kind: 'in-memory' };

/**
 * An app's own part of the page's path, after the tenant's and the app's (`notes/4f2a` of `/acme/notes/notes/4f2a`;
 * `''`: the app's start). The shell passes it on unread: what a path means is the app's, also that it means nothing.
 */
type AppRoute = {
  readonly path: string;
  /** Shows another place of the app, as a new entry of the browser's history, or (`replace`) in the current one's. */
  navigate(path: string, options?: { replace?: boolean }): void;
  /**
   * Calls the listener after each change of `path`: the app's own `navigate()`, Back and Forward, a link.
   * Returns the function that ends it.
   */
  onChange(listener: () => void): () => void;
};

/** What of an app's host is the same for every app of a tenant. */
type ShellHost = Omit<AppHost, 'files' | 'events' | 'route'>;

/** Something that happened in a tenant, published by an app. */
type AppEvent = {
  id: string;
  /** The id of the app that published it. */
  app: string;
  /** The app's name for what happened: `note-changed`. */
  type: string;
  /** What happened, as a sentence without its subject: `changed the note "Launch plan"`. */
  text: string;
  /** What the app gave along. */
  data: Readonly<Record<string, unknown>>;
  /** Who did it; `null`: the account is gone. */
  actor: { id: string; name: string } | null;
  /** When, as an ISO 8601 text. */
  time: string;
};

/**
 * A tenant's events for an app. They are kept: the dashboard's activity lists them, and the bell of the users an
 * event is addressed to. Read by who may use the publishing app.
 */
type AppEvents = {
  /**
   * Tells what happened. `type`: the app's name for it, lower case letters, digits and hyphens. `text`: a sentence
   * without its subject, which is the user. `to`: the ids of the users it is addressed to (their bell shows it);
   * the user themselves is left out.
   */
  publish(
    type: string,
    event: { text: string; data?: Readonly<Record<string, unknown>>; to?: readonly string[] },
  ): Promise<void>;
  /**
   * Listens to the events of a name while the app is shown, also other users': `notes.note-changed`, an app's
   * (`notes.*`) or all (`*`). Returns the function that ends it.
   */
  subscribe(pattern: string, listener: (event: AppEvent) => void): () => void;
};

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

/** A card of an app on a tenant's start page (the module's export `cards`): the shell frames, places and orders it. */
type DashboardCard = {
  /** Unique among the app's cards. */
  id: string;
  title: string;
  /** How much room it takes: `wide` is two cards' width where there is room. `small` by default. */
  size?: 'small' | 'wide';
  /** Its place among its app's cards: the higher, the earlier. `0` by default. */
  priority?: number;
  /** Its content, asked whenever the start page is shown. An error it throws shows in the card. */
  load(host: AppHost): DashboardContent | Promise<DashboardContent>;
};

/** A card's content: data of a kind the shell renders in its own look, or an element of the app's. */
type DashboardContent =
  /** Bars, each a value of a most (`text`: the value as the user reads it). */
  | {
    kind: 'meters';
    items: readonly {
      label: string;
      value: number;
      max: number;
      text?: string;
      tone?: 'info' | 'success' | 'warning' | 'danger';
    }[];
  }
  /** Lines of a label, a muted detail below it and a time at the end; `empty`: the text without any. */
  | { kind: 'list'; items: readonly { label: string; detail?: string; time?: string }[]; empty?: string }
  /** Large numbers side by side, each with what it counts. */
  | { kind: 'numbers'; items: readonly { value: string; label: string }[] }
  /** The app's own content, for what no kind covers. It is in the shell's shadow tree: it brings its styles. */
  | { kind: 'element'; element: HTMLElement };

/**
 * Something to start in an app from outside it (the module's export `actions`): on a tenant's start page and in the
 * search. Choosing it opens the app at `path`, where the app does it.
 */
type AppAction = {
  /** Unique among the app's actions. */
  id: string;
  label: string;
  /** A CSS image; none: the app's icon. */
  icon?: string;
  /** The app's own part of the URL that starts it: `new`. */
  path: string;
  /** Its place among its app's actions: the higher, the earlier. `0` by default. */
  priority?: number;
};

type AppModule = {
  manifest: AppManifest;
  element: CustomElementConstructor;
  /** Its element for a tenant's administration, with the same `host`; shown to the tenant's administrators. */
  admin?: CustomElementConstructor;
  /** Its cards on a tenant's start page. */
  cards?: readonly DashboardCard[];
  /** What a user may start in it from the start page and the search. */
  actions?: readonly AppAction[];
};

/** The first segments of a tenant's own paths that are the shell's, so no app's id. */
const reservedIds: readonly string[] = ['desk'];

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/** An app's module by its URL: what it exports, checked. */
async function loadAppModule(url: string): Promise<AppModule> {
  // As a whole URL: the browser loads the file as it is. Vite's development server would take a path for a module of
  // the shell's source, and refuse a file of `public/`.
  const module: Partial<AppModule> = await import(/* @vite-ignore */ new URL(url, location.href).href);
  const { manifest, element, admin, cards, actions } = module;

  if (typeof manifest?.id !== 'string' || typeof manifest.name !== 'string') {
    throw new Error('The module exports no `manifest` with an `id` and a `name`.');
  }

  if (typeof element !== 'function') {
    throw new Error('The module exports no `element`, a custom element class.');
  }

  if (admin !== undefined && typeof admin !== 'function') {
    throw new Error('The module\'s `admin` is no custom element class.');
  }

  const isCard = (card: Partial<DashboardCard> | null) =>
    typeof card?.id === 'string' && typeof card.title === 'string' && typeof card.load === 'function';

  if (cards !== undefined && !(Array.isArray(cards) && cards.every(isCard))) {
    throw new Error('The module\'s `cards` is no list of cards, each with an `id`, a `title` and `load`.');
  }

  const isAction = (action: Partial<AppAction> | null) =>
    typeof action?.id === 'string' && typeof action.label === 'string' && typeof action.path === 'string';

  if (actions !== undefined && !(Array.isArray(actions) && actions.every(isAction))) {
    throw new Error('The module\'s `actions` is no list of actions, each with an `id`, a `label` and a `path`.');
  }

  return {
    manifest,
    element,
    ...(admin ? { admin } : {}),
    ...(cards ? { cards } : {}),
    ...(actions ? { actions } : {}),
  };
}

/** What the catalog keeps of the app of a module: the module's manifest, read and checked. */
async function appRecordOf(url: string): Promise<NewAppRecord> {
  const resolved = new URL(url, location.href);

  // A module of the shell's own origin is kept without it: the same row works wherever the shell is served.
  const module = resolved.origin === location.origin ? resolved.pathname + resolved.search : resolved.href;
  const { manifest, admin } = await loadAppModule(module);

  if (!/^[a-z][a-z0-9-]*$/.test(manifest.id) || reservedIds.includes(manifest.id)) {
    throw new Error(`"${manifest.id}" cannot be an app's id.`);
  }

  return {
    id: manifest.id,
    name: manifest.name,
    description: manifest.description ?? '',
    icon: manifest.icon ?? '',
    module,
    dependencies: manifest.dependencies ?? [],
    admin: admin !== undefined,
    fileHandlers: (manifest.fileHandlers ?? []).map(({ extensions, label }) => ({
      extensions: extensions.map((extension) => extension.toLowerCase().replace(/^\./, '')),
      label,
    })),
  };
}

/**
 * The apps App Desk ships with, by their folders of `apps/`, which are their ids. An app is after those it needs:
 * they are registered in this order.
 */
const shellApps = ['chat', 'files', 'notes', 'office', 'organizer', 'world-clock'] as const;

/** An app's module: its source while the development server serves it, else the file the build made of it. */
function moduleOf(app: string): string {
  return import.meta.env.DEV ? `/apps/${app}/index.ts` : `${import.meta.env.BASE_URL}apps/${app}.js`;
}

/**
 * Registers the apps App Desk ships with that the catalog lacks, each from its module. An operator's start does
 * it, so an instance has its apps without anybody registering them. An app that fails is left out, with a warning.
 * Resolves with whether the catalog has a new app; it never rejects.
 */
async function registerShellApps(catalog: CatalogPort): Promise<boolean> {
  let added = false;

  try {
    const registered = new Set((await catalog.list()).map(({ id }) => id));

    for (const app of shellApps.filter((id) => !registered.has(id))) {
      try {
        await catalog.register(await appRecordOf(moduleOf(app)));
        added = true;
      } catch (error) {
        console.warn(`The app "${app}" is not registered.`, error);
      }
    }
  } catch (error) {
    console.warn('The catalog could not be read, so no app is registered.', error);
  }

  return added;
}

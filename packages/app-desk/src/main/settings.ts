import type { I18nAdapter } from 'picoui';
import german from 'picoui/locales/de.json' with { type: 'json' };
import { createFluentTheme, createMantineTheme, createTheme } from 'picoui/themes';

import { client } from './apps.js';

export type { SettingChoice, UserSettings, WorkspaceLocale };
export {
  applySettings,
  applyWorkspace,
  BROWSER_ZONE,
  currentLocale,
  currentSettings,
  currentTimeZone,
  lastPath,
  loadSettings,
  saveLastPath,
  saveSettings,
  settingChoices,
  timeZones,
  workspaceChoices,
};

/** A user's settings of the shell: a row of the table `user_settings`. */
type UserSettings = {
  /**
   * The language of the formats and of picoui's own texts: `workspace` (as the tenant says), or one. The shell's
   * and the apps' texts are English.
   */
  language: string;
  color_scheme: string;
  theme: string;
  /** `default`: the theme's own accent. */
  accent: string;
  text_size: string;
  /** The formats of dates and numbers: `workspace` (as the tenant says), `language` (the language's), or a locale. */
  region: string;
  /** What the path `/` opens after the sign-in: the user's tenants, the default one, or where the user was last. */
  start: string;
  /** An IANA time zone; `''`: as the tenant says; `browser`: the device's. */
  time_zone: string;
  /** The id of the tenant that `start` = `default` opens; `''`: none. */
  default_tenant: string;
  /** Whether the opened apps stay alive, listed in the taskbar: `workspace` (as the tenant says), `on`, `off`. */
  keep_apps_open: string;
};

/** The settings with a set of values. The other ones are free: a time zone, a tenant. */
type ChoiceKey = Exclude<keyof UserSettings, 'time_zone' | 'default_tenant'>;

/** What a tenant says of its members' language, formats and time zone: for a member who chose none of their own. */
type WorkspaceLocale = {
  language: string;
  /** `language` (the language's), or a locale. */
  region: string;
  /** An IANA time zone; `''`: each member's device's. */
  time_zone: string;
};

type SettingChoice = {
  value: string;
  label: string;
  description?: string;
};

/** A user's time zone that is the device's, whatever the tenant says. */
const BROWSER_ZONE = 'browser';

const asWorkspace = { value: 'workspace', label: 'As the workspace says' } as const;

/** What a tenant may say of its members' language and formats; the first one is its default. */
const workspaceChoices = {
  language: [
    { value: 'en', label: 'English' },
    { value: 'de', label: 'Deutsch' },
  ],
  region: [
    { value: 'language', label: 'As the language' },
    { value: 'en-US', label: 'English (United States)' },
    { value: 'en-GB', label: 'English (United Kingdom)' },
    { value: 'de-DE', label: 'Deutsch (Deutschland)' },
    { value: 'de-AT', label: 'Deutsch (Österreich)' },
    { value: 'de-CH', label: 'Deutsch (Schweiz)' },
  ],
} as const satisfies Record<string, readonly SettingChoice[]>;

/** What each setting may be; the first one is its default. The accents' colors: `app-desk.css`, by `data-accent`. */
const settingChoices = {
  language: [asWorkspace, ...workspaceChoices.language],
  color_scheme: [
    { value: 'system', label: 'System' },
    { value: 'light', label: 'Light' },
    { value: 'dark', label: 'Dark' },
  ],
  theme: [
    { value: 'default', label: 'Default' },
    { value: 'fluent', label: 'Fluent UI style' },
    { value: 'mantine', label: 'Mantine style' },
  ],
  accent: [
    { value: 'default', label: 'The theme\'s own' },
    { value: 'blue', label: 'Blue' },
    { value: 'indigo', label: 'Indigo' },
    { value: 'violet', label: 'Violet' },
    { value: 'grape', label: 'Grape' },
    { value: 'pink', label: 'Pink' },
    { value: 'red', label: 'Red' },
    { value: 'orange', label: 'Orange' },
    { value: 'teal', label: 'Teal' },
    { value: 'green', label: 'Green' },
    { value: 'cyan', label: 'Cyan' },
  ],
  text_size: [
    { value: 'normal', label: 'Normal' },
    { value: 'small', label: 'Small' },
    { value: 'large', label: 'Large' },
  ],
  region: [asWorkspace, ...workspaceChoices.region],
  start: [
    { value: 'workspaces', label: 'Your workspaces', description: 'With only one, straight into it' },
    { value: 'default', label: 'Your default workspace', description: 'Chosen under Personal, Workspaces' },
    { value: 'last', label: 'Where you were last' },
  ],
  keep_apps_open: [
    asWorkspace,
    {
      value: 'on',
      label: 'Keep them open',
      description: 'An app stays as you left it, and the taskbar lists the open ones',
    },
    {
      value: 'off',
      label: 'One at a time',
      description: 'No taskbar; an app starts anew when you come back to it',
    },
  ],
} as const satisfies Record<ChoiceKey, readonly SettingChoice[]>;

const choiceKeys = Object.keys(settingChoices) as ChoiceKey[];

/** The time zones a user may choose. */
const timeZones: readonly string[] = Intl.supportedValuesOf('timeZone');

/** How much of the theme's text sizes each text size is. */
const textScales: Readonly<Record<string, number>> = { small: 0.9, normal: 1, large: 1.15 };

/** The copy of the settings in this browser, applied before anybody is signed in: no flash of the defaults. */
const STORAGE_KEY = 'app-desk-settings';

const locales: Readonly<Record<string, string>> = { en: 'en-US', de: 'de-DE' };
const themes = { default: createTheme, fluent: createFluentTheme, mantine: createMantineTheme } as const;
const messages: Readonly<Record<string, Readonly<Record<string, string>>>> = { ui: german };

let current = settingsOf(storedSettings());

/** What the shown tenant says, for the settings that are `workspace`. */
let workspace: WorkspaceLocale | null = null;

/** Where the user was last in a tenant, as the database has it. */
let last = '';

/** The settings applied now. */
function currentSettings(): UserSettings {
  return current;
}

/** The language of picoui's texts: the user's, else the shown tenant's, else English. */
function currentLanguage(): string {
  return current.language === 'workspace' ? (workspace?.language ?? 'en') : current.language;
}

/** The locale of the formats: the user's region, else the shown tenant's, else the language's (`de`: `de-DE`). */
function currentLocale(): string {
  const region = current.region === 'workspace' ? (workspace?.region ?? 'language') : current.region;

  return region === 'language' ? (locales[currentLanguage()] ?? 'en-US') : region;
}

/** The time zone to show times in: the user's, else the shown tenant's, else the browser's. */
function currentTimeZone(): string {
  const own = current.time_zone === BROWSER_ZONE ? '' : current.time_zone || workspace?.time_zone;

  return own || Intl.DateTimeFormat().resolvedOptions().timeZone;
}

/** The shown tenant's language, formats and time zone (`null`: no tenant is shown); applied where they differ. */
function applyWorkspace(locale: WorkspaceLocale | null): void {
  const { language, region, time_zone } = locale ?? {};
  const same = workspace?.language === language && workspace?.region === region && workspace?.time_zone === time_zone;

  workspace = locale === null
    ? null
    : { language: language ?? 'en', region: region ?? 'language', time_zone: time_zone ?? '' };

  if (!same) {
    applySettings();
  }
}

function lastPath(): string {
  return last;
}

/** Valid settings of anything: a missing or unknown value is the setting's default. */
function settingsOf(values: Readonly<Record<string, unknown>>): UserSettings {
  const chosen = Object.fromEntries(
    choiceKeys.map((key) => {
      const choices: readonly SettingChoice[] = settingChoices[key];

      return [key, choices.find(({ value }) => value === values[key])?.value ?? choices[0]?.value];
    }),
  ) as Record<ChoiceKey, string>;

  const { time_zone, default_tenant } = values;

  return {
    ...chosen,
    time_zone: typeof time_zone === 'string' && (time_zone === BROWSER_ZONE || timeZones.includes(time_zone))
      ? time_zone
      : '',
    default_tenant: typeof default_tenant === 'string' ? default_tenant : '',
  };
}

function storedSettings(): Record<string, unknown> {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}');
  } catch {
    return {};
  }
}

/** Makes the page look and speak as the settings say, and keeps them in this browser. */
function applySettings(settings: UserSettings = current): void {
  current = settingsOf(settings);

  const { color_scheme, theme, accent, text_size } = current;
  const language = currentLanguage();
  const page = document.documentElement;
  const root = document.querySelector('ui-app-root');

  page.lang = language;
  page.dataset['scheme'] = color_scheme;
  page.dataset['accent'] = accent;

  if (root) {
    // An accent of the user's is the default theme's, which reads the token `app-desk.css` sets by `data-accent`.
    const { accentColor, accentTextColor } = createTheme();

    const made = themes[theme as keyof typeof themes](accent === 'default' ? {} : { accentColor, accentTextColor });
    const scale = textScales[text_size] ?? 1;

    // The text size: every font size of the theme, so each element as a whole (their sizes are in `em`).
    const sizes = Object.entries(made)
      .filter(([key]) => scale !== 1 && /fontSize$/i.test(key))
      .map(([key, value]) => [key, `calc(${value} * ${scale})`]);

    root.theme = { ...made, ...Object.fromEntries(sizes) };
    root.i18n = adapterOf(language, currentLocale());
  }

  localStorage.setItem(STORAGE_KEY, JSON.stringify(current));
}

/** The signed-in user's settings from the database, applied. */
async function loadSettings(): Promise<void> {
  const { data, error } = await client().from('user_settings').select('*').maybeSingle();

  if (error) {
    throw new Error(error.message);
  }

  if (data) {
    last = typeof data.last_path === 'string' ? data.last_path : '';
    applySettings(settingsOf(data));
  }
}

/** Keeps where the user is in a tenant, for the next sign-in. */
async function saveLastPath(userId: string, path: string): Promise<void> {
  if (path !== last) {
    last = path;
    await client().from('user_settings').upsert({ user_id: userId, last_path: path });
  }
}

/** Applies the user's settings and keeps them in the database. */
async function saveSettings(settings: UserSettings, userId: string): Promise<void> {
  applySettings(settings);

  const { error } = await client()
    .from('user_settings')
    .upsert({ user_id: userId, ...current, default_tenant: current.default_tenant || null });

  if (error) {
    throw new Error(error.message);
  }
}

/** picoui's adapter: the locale of the formats, and picoui's own texts in the language (English: picoui's own). */
function adapterOf(language: string, locale: string): I18nAdapter {
  return {
    currentLocale: () => locale,
    translate: (namespace, key, params) => {
      const message = language === 'de' ? messages[namespace ?? '']?.[key] : undefined;

      return message === undefined ? null : render(message, params ?? {}, locale);
    },
  };
}

// A message of picoui's `locales/`: only what they use of MessageFormat 2 (a plural by `count`, values, numbers). An
// i18n library takes its place once the shell has texts of its own to translate.
function render(message: string, params: Readonly<Record<string, unknown>>, locale: string): string {
  const plural = /^\.input .* one \{\{(.*)\}\} \* \{\{(.*)\}\}$/.exec(message);
  const one = new Intl.PluralRules(locale).select(Number(params['count'])) === 'one';
  const pattern = plural === null ? message : (plural[one ? 1 : 2] ?? message);

  return pattern.replaceAll(/\{\$(\w+)[^}]*\}/g, (_match, name: string) => {
    const value = params[name];

    return typeof value === 'number' ? value.toLocaleString(locale) : String(value);
  });
}
